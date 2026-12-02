'use client';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import dynamic from 'next/dynamic';
import { getConfiguredPlaygroundOrigin } from '@/lib/playground-origin';

const Runtime = dynamic(() => import('@/app/components/LinuxPlaygroundRuntime'), {
  ssr: false,
  loading: () => <p role="status">正在加载 Linux Playground…</p>,
});

function canStartSession() {
  if (window.parent === window) return false;
  const allowedOrigin = getConfiguredPlaygroundOrigin();
  if (allowedOrigin !== undefined) return allowedOrigin === window.location.origin;

  try {
    return window.parent.location.origin === window.location.origin;
  } catch {
    return false;
  }
}

export default function PlaygroundSession({ sameSite }) {
  const [config, setConfig] = useState(null);
  const [error, setError] = useState('');
  const [preview, setPreview] = useState(null);

  useEffect(() => {
    if (!canStartSession()) {
      setError('请从文章打开端口映射 Playground。');
      return;
    }
    try {
      const options = window.location.hash ? JSON.parse(decodeURIComponent(window.location.hash.slice(1))) : {};
      if (!options || typeof options !== 'object' || Array.isArray(options)) throw new Error('Invalid options');
      setConfig(options);
    } catch {
      setError('无法读取 Playground 配置。');
    }
  }, []);

  useEffect(() => {
    function openPreview(event) {
      const url = new URL(event.detail, window.location.origin);
      if (url.origin === window.location.origin && url.pathname.startsWith('/playground/vm/')) {
        setPreview(url.href);
      }
    }
    window.addEventListener('unkernel:open-port', openPreview);
    return () => window.removeEventListener('unkernel:open-port', openPreview);
  }, []);

  if (!config && !error) return null;

  // Render outside the blog's Markdown styling scope in the embedded document.
  return createPortal(
    <main className="fixed inset-0 z-20 bg-[#0d1117] text-white" data-full-port-urls={sameSite || window.top === window ? '' : undefined}>
      {error && <p role="alert">{error}</p>}
      {config && <Runtime config={{ ...config, height: '100%' }} ports autoStart={config.autoStart === true} />}
      {preview && (
        <div className="absolute inset-0 z-10 flex flex-col bg-white text-black">
          <button type="button" className="self-start px-3 py-2 font-semibold focus-visible:ring-2" onClick={() => setPreview(null)}>
            返回端口面板
          </button>
          <iframe className="min-h-0 w-full flex-1 border-0" title="映射端口预览" src={preview} />
        </div>
      )}
    </main>,
    document.body,
  );
}
