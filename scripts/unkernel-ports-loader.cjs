module.exports = function openMappedPortsInPlace(source) {
  // Keep the guest preview in the VM's browser storage partition.
  const open = 'window.dispatchEvent(new CustomEvent("unkernel:open-port", { detail: url }))';
  const replacements = [
    ['export function PortsPanel({ controller }) {', `const temporaryMappings = new WeakMap();
function readMappings(controller) {
    const { instanceId, persist } = controller.getState().config;
    return persist ? loadMappings(instanceId) : (temporaryMappings.get(controller) ?? []);
}
export function PortsPanel({ controller }) {`],
    ['const [maps, setMaps] = useState(() => loadMappings(id));',
      'const [maps, setMaps] = useState(() => readMappings(controller));'],
    ['useEffect(() => { setMaps(loadMappings(id)); }, [id]);',
      'useEffect(() => { setMaps(readMappings(controller)); }, [controller, id, st.config.persist]);'],
    ['const persist = (next) => { setMaps(next); saveMappings(id, next); };', `const persist = (next) => {
        setMaps(next);
        if (st.config.persist) saveMappings(id, next);
        else temporaryMappings.set(controller, next);
    };`],
    ['const st = useControllerState(controller);',
      'const st = useControllerState(controller);\n    const fullUrls = !!document.querySelector("[data-full-port-urls]");'],
    ['_jsx("a", { href: url, target: "_blank", rel: "noreferrer", className: "unk-mono", children: url })',
      'fullUrls && running && st.swReady ? _jsx("a", { href: url, target: "_blank", rel: "noopener noreferrer", className: "unk-mono", children: url }) : _jsx("span", { className: "unk-mono", children: new URL(url).pathname })'],
    ['_jsx("button", { onClick: () => copy(r.port), children: copied === r.port ? "Copied" : "Copy" })',
      'fullUrls && running && st.swReady && _jsx("button", { onClick: () => copy(r.port), children: copied === r.port ? "Copied" : "Copy URL" })'],
    ['onClick: () => window.open(url, "_blank"), children: "Open"',
      `disabled: !running || !st.swReady, onClick: () => ${open}, children: "Open"`],
    ['placeholder: "port", value: manual', 'placeholder: "port", disabled: !running, value: manual'],
    ['onClick: addManual, children: "Map port"', 'onClick: addManual, disabled: !running, children: "Map port"'],
    ['!st.swReady && _jsx', 'running && !st.swReady && _jsx'],
    ['["No listening TCP ports. Try ", _jsx("code", { children: "python3 -m http.server 8000" }), " or ", _jsx("code", { children: "busybox httpd -f -p 8080" }), " in the terminal."]',
      '"Waiting for a guest service to listen. Start a server in Terminal, then scan for its port."'],
    ['The tab hosting this VM must stay open.',
      'Use Open to preview the service here. When a full URL is shown, open it in another tab in this browser. Keep the article open while the VM is running.'],
  ];

  for (const [original, replacement] of replacements) {
    if (!source.includes(original)) {
      throw new Error('Review the port preview integration after upgrading unkernel-linux-react.');
    }
    source = source.replace(original, replacement);
  }
  return source;
};
