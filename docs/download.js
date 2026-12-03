(() => {
  'use strict';

  const repository = 'blake316026-byte/sms-workbench-client';
  const downloadBase = `https://github.com/${repository}/releases/download`;
  const page = document.querySelector('[data-platform]');
  if (!page) return;

  const platform = page.dataset.platform;
  const filenames = {
    mac: ['SMS-Workbench-macOS-universal', '.dmg'],
    windows: ['SMS-Workbench-Windows-x64', '.zip'],
  };
  if (!Object.hasOwn(filenames, platform)) return;

  function assetFor(release, base, extension) {
    const tag = release.tag_name;
    const allowed = [`${base}-${tag}${extension}`, `${base}${extension}`];
    for (const name of allowed) {
      const expectedUrl = `${downloadBase}/${tag}/${name}`;
      const asset = release.assets.find(candidate =>
        candidate?.name === name && candidate.state === 'uploaded' &&
        Number.isSafeInteger(candidate.size) && candidate.size > 0 &&
        candidate.browser_download_url === expectedUrl
      );
      if (asset) return asset;
    }
    return null;
  }

  async function refresh() {
    const notice = document.querySelector('[data-update-notice]');
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    try {
      const response = await fetch(`https://api.github.com/repos/${repository}/releases/latest`, {
        headers: { Accept: 'application/vnd.github+json' },
        cache: 'no-cache',
        signal: controller.signal,
      });
      if (!response.ok) throw new Error('Release lookup failed');

      const release = await response.json();
      if (!/^v\d+\.\d+\.\d+$/.test(release.tag_name) || release.draft || release.prerelease ||
          !Array.isArray(release.assets)) throw new Error('Invalid release');
      const asset = assetFor(release, ...filenames[platform]);
      if (!asset) throw new Error('Expected installer missing');

      const checksum = assetFor(release, 'SHA256SUMS', '.txt');
      page.querySelector('[data-download]').href = asset.browser_download_url;
      page.querySelector('[data-version]').textContent = release.tag_name;
      page.querySelector('[data-size]').textContent =
        `${new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 1 }).format(asset.size / 1e6)} MB`;
      const checksumLink = document.querySelector('[data-checksum]');
      if (checksum) checksumLink.href = checksum.browser_download_url;
      else checksumLink.hidden = true;
    } catch {
      notice.hidden = false;
    } finally {
      clearTimeout(timeout);
    }
  }

  refresh();
})();
