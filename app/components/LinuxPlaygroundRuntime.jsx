'use client';

import { useEffect, useRef } from 'react';
import { UnkernelLinux } from 'unkernel-linux-react';
import kernel from 'unkernel/package.json';

export default function LinuxPlaygroundRuntime({ config, ports = false, autoStart = false }) {
  const vm = useRef(null);

  useEffect(() => {
    if (autoStart) return;
    const handle = vm.current;
    // Version 0.1.0 only disposes instances it started automatically.
    return () => {
      const status = handle?.controller.getState().status;
      if (status === 'booting' || status === 'running') void handle.stop();
    };
  }, [autoStart, config.instanceId]);

  return (
    <UnkernelLinux
      ref={vm}
      distro="alpine"
      memoryMiB={128}
      persist={false}
      height={420}
      initTypingDelay={0}
      initStopOnError
      distroBaseUrl={process.env.NEXT_PUBLIC_UNKERNEL_DISTRO_BASE_URL || `/distros/${kernel.version}/`}
      {...config}
      autoStart={autoStart}
      panels={ports ? ['terminal', 'ports'] : ['terminal']}
      // Version 0.1.0 always attempts registration. This URL rejects it immediately for inline terminals.
      swUrl={ports ? '/playground/vm-sw.js' : 'data:,'}
    />
  );
}
