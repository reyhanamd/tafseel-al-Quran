"use client";

import React, { useEffect, useRef, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { Loader2, Download, FileText } from 'lucide-react';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

interface InPagePdfViewerProps {
  url: string;
  title?: string;
}

export const InPagePdfViewer: React.FC<InPagePdfViewerProps> = ({ url, title }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const pagesHostRef = useRef<HTMLDivElement>(null);
  const [numPages, setNumPages] = useState<number>(0);
  const [renderedCount, setRenderedCount] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    let loadingTask: pdfjsLib.PDFDocumentLoadingTask | null = null;
    const host = pagesHostRef.current;

    if (host) {
      host.textContent = '';
    }
    setLoading(true);
    setError(null);
    setNumPages(0);
    setRenderedCount(0);

    const renderAllPages = async () => {
      try {
        loadingTask = pdfjsLib.getDocument({
          url,
          withCredentials: false,
        });

        const pdf = await loadingTask.promise;
        if (cancelled) {
          loadingTask.destroy().catch(() => {});
          return;
        }

        setNumPages(pdf.numPages);

        const availableWidth = Math.max(
          280,
          Math.min(containerRef.current?.clientWidth || 720, 860)
        );
        const dpr = Math.min(window.devicePixelRatio || 1, 2);

        for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
          if (cancelled) break;

          const page = await pdf.getPage(pageNumber);
          if (cancelled) break;

          const unscaledViewport = page.getViewport({ scale: 1 });
          const cssScale = availableWidth / unscaledViewport.width;
          const renderViewport = page.getViewport({ scale: cssScale * dpr });

          const pageWrapper = document.createElement('div');
          pageWrapper.className = 'space-y-2 pb-6 border-b border-stone-200/70 last:border-b-0';

          const pageHeader = document.createElement('div');
          pageHeader.className =
            'flex items-center justify-between text-[11px] font-mono uppercase tracking-wider text-stone-400';
          pageHeader.textContent = `Page ${pageNumber} of ${pdf.numPages}`;

          const canvas = document.createElement('canvas');
          canvas.width = Math.floor(renderViewport.width);
          canvas.height = Math.floor(renderViewport.height);
          canvas.className =
            'w-full h-auto block rounded-lg border border-stone-200/80 bg-white shadow-sm';

          pageWrapper.appendChild(pageHeader);
          pageWrapper.appendChild(canvas);

          if (pagesHostRef.current && !cancelled) {
            pagesHostRef.current.appendChild(pageWrapper);
          }

          const renderTask = page.render({
            canvas,
            viewport: renderViewport,
          });
          await renderTask.promise;
          page.cleanup();

          if (!cancelled) {
            setRenderedCount(pageNumber);
            if (pageNumber === 1) {
              setLoading(false);
            }
          }
        }

        if (!cancelled) {
          setLoading(false);
        }
      } catch (err) {
        if (!cancelled) {
          console.error('Failed to render PDF pages inline:', err);
          setError('Could not render PDF pages inline in this browser.');
          setLoading(false);
        }
      }
    };

    renderAllPages();

    return () => {
      cancelled = true;
      if (loadingTask) {
        loadingTask.destroy().catch(() => {});
      }
    };
  }, [url]);

  return (
    <div ref={containerRef} className="w-full space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 py-2 border-y border-stone-200/70 text-xs">
        <div className="flex items-center gap-2 text-stone-700 font-medium">
          <FileText size={14} className="text-brand-accent shrink-0" />
          <span>
            {numPages > 0
              ? `Showing ${renderedCount} of ${numPages} pages`
              : 'Preparing PDF pages...'}
          </span>
          {numPages > 0 && renderedCount < numPages && (
            <Loader2 size={13} className="animate-spin text-brand-accent" />
          )}
        </div>

        <a
          href={url}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-brand-accent hover:text-stone-900 transition-colors"
        >
          <Download size={13} />
          <span>Save PDF</span>
        </a>
      </div>

      {loading && renderedCount === 0 && (
        <div className="flex flex-col items-center justify-center py-12 gap-3 text-stone-500">
          <Loader2 size={24} className="animate-spin text-brand-accent" />
          <p className="text-xs font-inter">
            Loading {title ? `"${title}"` : 'PDF'} pages inside page...
          </p>
        </div>
      )}

      {error && (
        <div className="space-y-3">
          <div className="rounded-xl overflow-hidden border border-stone-200/80 bg-white shadow-sm">
            <iframe
              src={`${url}#toolbar=1&navpanes=0&view=FitH`}
              title={title || 'PDF Document Preview'}
              className="w-full h-[72vh] min-h-[460px] bg-white"
            />
          </div>
          <div className="flex items-center justify-between gap-3 text-xs text-stone-500">
            <span>Embedded PDF preview inside page</span>
            <a
              href={url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 font-medium text-brand-accent hover:text-stone-900 transition-colors"
            >
              <Download size={13} />
              <span>Open / Download Full PDF</span>
            </a>
          </div>
        </div>
      )}

      <div ref={pagesHostRef} className="space-y-6" />
    </div>
  );
};
