'use client';

import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { getConfiguredPlaygroundOrigin, sameOriginPortInstanceId } from '@/lib/playground-origin';

const Runtime = dynamic(() => import('./LinuxPlaygroundRuntime'), {
  ssr: false,
  loading: () => <p role="status">正在加载 Linux Playground…</p>,
});

function getPortsOrigin() {
  const configured = getConfiguredPlaygroundOrigin();
  const origin = configured === undefined ? window.location.origin : configured;
  return { origin, sameOrigin: origin === window.location.origin };
}

export default function LinuxPlayground({
  title = 'Linux Playground',
  autoStart = false,
  ports = false,
  instanceId,
  distro,
  distroUrl,
  memoryMiB,
  persist,
  wisp,
  height,
  initCommands,
  initWhen,
  packageUrl,
}) {
  const [portsOrigin, setPortsOrigin] = useState(null);
  useEffect(() => {
    if (ports) setPortsOrigin(getPortsOrigin());
  }, [ports]);

  const config = Object.fromEntries(Object.entries({
    instanceId, distro, distroUrl, memoryMiB, persist, wisp, height, initCommands, initWhen, packageUrl,
  }).filter(([, value]) => value !== undefined));
  return (
    <section className="my-4 min-w-0 rounded-lg border border-gray-300 p-3" aria-label={title}>
      <strong>{title}</strong>
      {ports && portsOrigin?.origin === null && <p role="status">Playground 的访问地址无效，请检查部署配置。</p>}
      {ports && portsOrigin?.origin && (
        <iframe
          className="mt-3 block w-full border-0"
          style={{ height: height ?? 420 }}
          title={title}
          allow="clipboard-write"
          sandbox={portsOrigin.sameOrigin ? undefined : 'allow-scripts allow-same-origin allow-forms allow-popups'}
          src={`${portsOrigin.origin}/playground/session#${encodeURIComponent(JSON.stringify({
            ...config,
            instanceId: portsOrigin.sameOrigin ? sameOriginPortInstanceId(instanceId) : instanceId,
            autoStart,
          }))}`}
        />
      )}
      {!ports && <div className="mt-3"><Runtime config={config} autoStart={autoStart} /></div>}
    </section>
  );
}
