// Zero-dependency pure TypeScript PKZIP (STORE) builder for client-side PWA bundle download

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(data: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < data.length; i++) {
    c = CRC_TABLE[(c ^ data[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

interface ZipEntry {
  name: string;
  data: Uint8Array;
}

function buildZipBlob(entries: ZipEntry[]): Blob {
  const encoder = new TextEncoder();
  const localParts: Uint8Array[] = [];
  const centralParts: Uint8Array[] = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBytes = encoder.encode(entry.name);
    const data = entry.data;
    const crc = crc32(data);

    // Local file header (30 bytes + name)
    const lh = new Uint8Array(30 + nameBytes.length);
    const lhv = new DataView(lh.buffer);
    lhv.setUint32(0, 0x04034b50, true); // signature
    lhv.setUint16(4, 20, true); // version needed
    lhv.setUint16(6, 0, true); // flags
    lhv.setUint16(8, 0, true); // compression = STORE
    lhv.setUint16(10, 0, true); // mod time
    lhv.setUint16(12, 0, true); // mod date
    lhv.setUint32(14, crc, true);
    lhv.setUint32(18, data.length, true); // compressed size
    lhv.setUint32(22, data.length, true); // uncompressed size
    lhv.setUint16(26, nameBytes.length, true);
    lhv.setUint16(28, 0, true); // extra length
    lh.set(nameBytes, 30);

    localParts.push(lh, data);

    // Central directory header (46 bytes + name)
    const ch = new Uint8Array(46 + nameBytes.length);
    const chv = new DataView(ch.buffer);
    chv.setUint32(0, 0x02014b50, true);
    chv.setUint16(4, 20, true); // version made by
    chv.setUint16(6, 20, true); // version needed
    chv.setUint16(8, 0, true);
    chv.setUint16(10, 0, true); // STORE
    chv.setUint16(12, 0, true);
    chv.setUint16(14, 0, true);
    chv.setUint32(16, crc, true);
    chv.setUint32(20, data.length, true);
    chv.setUint32(24, data.length, true);
    chv.setUint16(28, nameBytes.length, true);
    chv.setUint16(30, 0, true); // extra
    chv.setUint16(32, 0, true); // comment
    chv.setUint16(34, 0, true); // disk start
    chv.setUint16(36, 0, true); // internal attr
    chv.setUint32(38, 0, true); // external attr
    chv.setUint32(42, offset, true); // relative offset
    ch.set(nameBytes, 46);

    centralParts.push(ch);
    offset += lh.length + data.length;
  }

  const centralSize = centralParts.reduce((s, p) => s + p.length, 0);

  // End of central directory (22 bytes)
  const eocd = new Uint8Array(22);
  const eocdv = new DataView(eocd.buffer);
  eocdv.setUint32(0, 0x06054b50, true);
  eocdv.setUint16(4, 0, true);
  eocdv.setUint16(6, 0, true);
  eocdv.setUint16(8, entries.length, true);
  eocdv.setUint16(10, entries.length, true);
  eocdv.setUint32(12, centralSize, true);
  eocdv.setUint32(16, offset, true);
  eocdv.setUint16(20, 0, true);

  return new Blob([...localParts, ...centralParts, eocd] as BlobPart[], {
    type: 'application/zip',
  });
}

function createPackagingReadme(originUrl: string): string {
  return `CADENCE — DEVIL EMBLEM PWA & ANDROID APK PACKAGING GUIDE
=========================================================

Included in this offline bundle:
- manifest.json              (Standalone Web App Manifest)
- sw.js                      (Cache-First Offline Service Worker)
- icon.svg                   (Primary Geometric Devil / Horned Emblem SVG)
- pwa-192x192.png            (Android/Chromium launcher icon)
- pwa-512x512.png            (Play Store / splash icon)
- pwa-maskable-512x512.png   (Adaptive maskable icon with safe-zone padding)
- apple-touch-icon.png       (180x180 iOS Safari Home Screen icon)

IMPORTANT NOTE:
A static browser cannot compile or cryptographically sign an Android .apk file
completely offline inside the browser itself. To generate a signed .apk using
these icons and your hosted PWA URL, follow either method below:

OPTION 1 — PWABuilder (Recommended, No Coding Required)
1. Deploy or publish this app to an HTTPS URL:
   Current URL: ${originUrl}
2. Visit https://www.pwabuilder.com on desktop.
3. Paste your HTTPS URL and click "Start".
4. Open "Package For Stores" -> select "Android".
5. Verify the Devil Emblem icon (512x512 & maskable) and package ID
   (e.g., app.cadence.routine) are loaded cleanly.
6. Choose "Download Package" to get a signed .apk + .aab + signing keystore.
7. Transfer the .apk to your Android phone and install it directly.

OPTION 2 — Google Bubblewrap CLI (Trusted Web Activity / TWA)
1. Install Node.js and run:
   npm install -g @bubblewrap/cli
2. Initialize from your live manifest URL:
   bubblewrap init --manifest ${originUrl}/manifest.json
3. Build the signed Android APK:
   bubblewrap build
4. Install via USB or share app-release-signed.apk to your device:
   adb install app-release-signed.apk

All routine data stays 100% local in localStorage and works offline immediately
after first launch thanks to the cache-first Service Worker.
`;
}

const BUNDLE_FILES = [
  'manifest.json',
  'sw.js',
  'icon.svg',
  'pwa-192x192.png',
  'pwa-512x512.png',
  'pwa-maskable-512x512.png',
  'apple-touch-icon.png',
];

export async function downloadPWABundleZip(): Promise<{ ok: boolean; fileCount: number }> {
  const entries: ZipEntry[] = [];
  const encoder = new TextEncoder();

  for (const name of BUNDLE_FILES) {
    try {
      const res = await fetch(`/${name}`);
      if (res.ok) {
        const buf = await res.arrayBuffer();
        entries.push({ name, data: new Uint8Array(buf) });
      }
    } catch {
      // Skip unavailable file cleanly
    }
  }

  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://your-domain.com';
  entries.push({
    name: 'README-ANDROID-APK.txt',
    data: encoder.encode(createPackagingReadme(origin)),
  });

  if (entries.length === 0) return { ok: false, fileCount: 0 };

  const zipBlob = buildZipBlob(entries);
  const url = URL.createObjectURL(zipBlob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'cadence-devil-pwa-bundle.zip';
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);

  return { ok: true, fileCount: entries.length };
}
