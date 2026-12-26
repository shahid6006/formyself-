import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Download,
  FolderArchive,
  Package,
  Share,
  Smartphone,
  X,
} from 'lucide-react';
import { DevilEmblem } from './DevilEmblem';
import { downloadPWABundleZip } from '../lib/pwaBundle';
import { triggerHaptic } from '../lib/timeEngine';

interface InstallPromptModalProps {
  open: boolean;
  isInstallable: boolean;
  isIOS: boolean;
  isAndroid: boolean;
  onInstall: () => Promise<boolean>;
  onDismiss: () => void;
}

/**
 * Optional URL for a pre-compiled, signed Android APK release.
 * Leave empty to show the honest offline build notice & PWA bundle download.
 */
const ANDROID_APK_RELEASE_URL = '';

export const InstallPromptModal: React.FC<InstallPromptModalProps> = ({
  open,
  isInstallable,
  isIOS,
  isAndroid,
  onInstall,
  onDismiss,
}) => {
  const [installing, setInstalling] = useState(false);
  const [packingZip, setPackingZip] = useState(false);
  const [zipStatus, setZipStatus] = useState<string | null>(null);
  const [showApkGuide, setShowApkGuide] = useState(false);

  if (!open) return null;

  const handleInstallClick = async () => {
    triggerHaptic(12);
    setInstalling(true);
    try {
      const accepted = await onInstall();
      if (accepted) onDismiss();
    } finally {
      setInstalling(false);
    }
  };

  const handleDownloadZip = async () => {
    triggerHaptic(12);
    setPackingZip(true);
    setZipStatus(null);
    try {
      const res = await downloadPWABundleZip();
      setZipStatus(
        res.ok
          ? `Downloaded cadence-devil-pwa-bundle.zip (${res.fileCount} files).`
          : 'Could not bundle PWA assets.'
      );
    } finally {
      setPackingZip(false);
    }
  };

  return (
    <div
      className="animate-cadence-scrim fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Install or get Android app"
      onClick={onDismiss}
    >
      <div
        className="w-full max-w-md rounded-t-3xl sm:rounded-3xl cadence-glass bg-white/95 dark:bg-[#09090d]/95 p-5 sm:p-6 shadow-2xl max-h-[92vh] overflow-y-auto animate-cadence-sheet pb-safe"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-neutral-300 dark:bg-neutral-700 sm:hidden" />

        {/* Devil Emblem Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-neutral-950 border border-red-500/25 shrink-0">
              <DevilEmblem className="w-10 h-10" />
            </div>
            <div>
              <h2 className="text-base font-semibold tracking-tight text-neutral-950 dark:text-neutral-50">
                Install / Get Android App
              </h2>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                Standalone · 100% offline cache-first
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onDismiss}
            aria-label="Close install dialog"
            className="flex h-9 w-9 items-center justify-center rounded-xl text-neutral-500 hover:bg-neutral-100 dark:hover:bg-white/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="mt-5 space-y-3">
          {/* 1. Native One-Tap PWA Install (beforeinstallprompt) */}
          <div className="rounded-2xl cadence-glass-inset p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 text-xs font-semibold text-neutral-950 dark:text-neutral-50">
                <Smartphone className="w-4 h-4 text-red-500" aria-hidden="true" />
                Direct App Install
              </span>
              <span className="text-[11px] text-neutral-500 dark:text-neutral-400">
                {isInstallable ? 'Prompt Ready' : isIOS ? 'iOS Safari' : isAndroid ? 'Android' : 'Web App'}
              </span>
            </div>

            {isInstallable ? (
              <button
                type="button"
                onClick={handleInstallClick}
                disabled={installing}
                className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-red-600 to-orange-500 text-sm font-semibold text-white hover:opacity-95 active:scale-[0.98] transition-all cursor-pointer disabled:opacity-60"
              >
                <Download className="w-4 h-4" aria-hidden="true" />
                <span>{installing ? 'Opening installer…' : 'Install Cadence Now'}</span>
              </button>
            ) : isIOS ? (
              <p className="text-xs leading-relaxed text-neutral-600 dark:text-neutral-400 flex items-start gap-2">
                <Share className="w-4 h-4 text-red-400 shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  Safari blocks automatic install prompts: tap <strong>Share</strong>, then{' '}
                  <strong>Add to Home Screen</strong> to launch Cadence with the Devil icon.
                </span>
              </p>
            ) : (
              <p className="text-xs leading-relaxed text-neutral-600 dark:text-neutral-400">
                Direct browser install activates over HTTPS once the app finishes caching. You can
                also download the complete PWA bundle below or package a signed Android APK.
              </p>
            )}
          </div>

          {/* 2. Download PWA Bundle (.zip) + Android APK Release Slot */}
          <div className="rounded-2xl cadence-glass-inset p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 text-xs font-semibold text-neutral-950 dark:text-neutral-50">
                <FolderArchive className="w-4 h-4 text-orange-500" aria-hidden="true" />
                Download PWA Bundle (.zip)
              </span>
              <span className="text-[11px] text-neutral-500 dark:text-neutral-400">
                Icons + SW + Guide
              </span>
            </div>

            <p className="text-[11px] leading-relaxed text-neutral-600 dark:text-neutral-400">
              Includes <code className="font-tabular">manifest.json</code>, cache-first{' '}
              <code className="font-tabular">sw.js</code>, the Devil SVG, all 192/512/maskable PNG
              icons, and a ready-to-follow APK build guide.
            </p>

            <div className="grid grid-cols-1 gap-2">
              <button
                type="button"
                onClick={handleDownloadZip}
                disabled={packingZip}
                className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-neutral-950 dark:bg-white text-xs font-semibold text-white dark:text-neutral-950 hover:opacity-90 active:scale-[0.98] transition-all cursor-pointer disabled:opacity-60"
              >
                <FolderArchive className="w-4 h-4" aria-hidden="true" />
                <span>{packingZip ? 'Packaging ZIP…' : 'Download PWA Bundle (.zip)'}</span>
              </button>

              {ANDROID_APK_RELEASE_URL ? (
                <a
                  href={ANDROID_APK_RELEASE_URL}
                  download
                  className="w-full min-h-[42px] inline-flex items-center justify-center gap-2 rounded-xl border border-red-500/35 bg-red-500/10 text-xs font-semibold text-red-600 dark:text-red-400 hover:bg-red-500/15 transition-colors"
                >
                  <Package className="w-4 h-4" aria-hidden="true" />
                  <span>Download Signed Android APK</span>
                </a>
              ) : (
                <div className="rounded-xl border border-neutral-200 dark:border-white/[0.08] bg-neutral-100/70 dark:bg-black/40 px-3 py-2 text-[11px] text-neutral-600 dark:text-neutral-400">
                  <span className="font-semibold text-neutral-800 dark:text-neutral-200">
                    Android APK Release Slot:
                  </span>{' '}
                  A static browser cannot self-compile a signed <code className="font-tabular">.apk</code>{' '}
                  offline without a packager/build step. Use the guide below to wrap this hosted PWA.
                </div>
              )}
            </div>

            {zipStatus && (
              <p className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                {zipStatus}
              </p>
            )}
          </div>

          {/* 3. Collapsible Step-by-Step PWABuilder / TWA APK Guide */}
          <div className="rounded-2xl cadence-glass-inset overflow-hidden">
            <button
              type="button"
              onClick={() => setShowApkGuide((v) => !v)}
              className="flex w-full items-center justify-between gap-2 px-3.5 py-3 text-left text-xs font-semibold text-neutral-900 dark:text-neutral-100 cursor-pointer"
            >
              <span className="inline-flex items-center gap-2">
                <Package className="w-4 h-4 text-indigo-500 dark:text-cyan-400" aria-hidden="true" />
                Wrap Into a Signed Android .apk (PWABuilder / TWA)
              </span>
              {showApkGuide ? (
                <ChevronUp className="w-4 h-4 text-neutral-500 shrink-0" />
              ) : (
                <ChevronDown className="w-4 h-4 text-neutral-500 shrink-0" />
              )}
            </button>

            {showApkGuide && (
              <div className="border-t border-neutral-200/80 dark:border-white/[0.08] px-3.5 py-3 space-y-2 text-[11px] leading-relaxed text-neutral-600 dark:text-neutral-400">
                <p>
                  <strong className="text-neutral-900 dark:text-neutral-100">
                    Method A — PWABuilder (fastest):
                  </strong>{' '}
                  Open <span className="font-tabular text-neutral-900 dark:text-neutral-200">pwabuilder.com</span>,
                  paste your published HTTPS app URL, choose <strong>Package For Stores → Android</strong>,
                  confirm the 512×512 &amp; maskable Devil icon appear, and download the signed{' '}
                  <code className="font-tabular">.apk</code> + keystore.
                </p>
                <p>
                  <strong className="text-neutral-900 dark:text-neutral-100">
                    Method B — Bubblewrap TWA CLI:
                  </strong>{' '}
                  Run <code className="font-tabular text-neutral-900 dark:text-neutral-200">npm i -g @bubblewrap/cli</code>,
                  then <code className="font-tabular text-neutral-900 dark:text-neutral-200">bubblewrap init --manifest &lt;your-url&gt;/manifest.json</code>{' '}
                  followed by <code className="font-tabular text-neutral-900 dark:text-neutral-200">bubblewrap build</code>{' '}
                  to compile <code className="font-tabular">app-release-signed.apk</code>.
                </p>
              </div>
            )}
          </div>
        </div>

        <div className="mt-4">
          <button
            type="button"
            onClick={onDismiss}
            className="w-full min-h-[44px] rounded-xl border border-neutral-300 dark:border-white/15 text-sm font-medium text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-white/[0.06] cursor-pointer"
          >
            Continue to App
          </button>
        </div>
      </div>
    </div>
  );
};
