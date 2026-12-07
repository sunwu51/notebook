import { useEffect, useRef, useState } from 'react';

async function readArticles(params, signal) {
  const query = new URLSearchParams(params);
  const res = await fetch(`/api/articles?${query}`, { signal });
  const data = await res.json().catch(() => null);
  if (res.status === 401 && data?.error === 'unauthorized') {
    throw new Error('登录已过期，请刷新页面重新登录');
  }
  if (!res.ok || !data) throw new Error(data?.error || `读取文章失败（HTTP ${res.status}）`);
  return data;
}

export default function ArticlePicker({ onOpen, onClose }) {
  const [months, setMonths] = useState([]);
  const [files, setFiles] = useState([]);
  const [month, setMonth] = useState('');
  const [filename, setFilename] = useState('');
  const [listing, setListing] = useState(true);
  const [opening, setOpening] = useState(false);
  const [error, setError] = useState('');
  const openingRequest = useRef(null);

  useEffect(() => {
    const controller = new AbortController();
    setListing(true);
    readArticles(month ? { month } : {}, controller.signal)
      .then((data) => {
        if (controller.signal.aborted) return;
        if (month) setFiles(data.files);
        else setMonths(data.months);
      })
      .catch((e) => { if (!controller.signal.aborted) setError(e.message); })
      .finally(() => { if (!controller.signal.aborted) setListing(false); });
    return () => controller.abort();
  }, [month]);

  useEffect(() => () => openingRequest.current?.abort(), []);

  const chooseMonth = (event) => {
    setMonth(event.target.value);
    setFilename('');
    setFiles([]);
    setError('');
  };

  const open = async () => {
    const controller = new AbortController();
    openingRequest.current = controller;
    setOpening(true);
    setError('');
    try {
      const article = await readArticles({ month, filename }, controller.signal);
      if (!controller.signal.aborted) onOpen({ month, filename, ...article });
    } catch (e) {
      if (!controller.signal.aborted) setError(e.message);
    } finally {
      if (!controller.signal.aborted) setOpening(false);
    }
  };

  const control = 'rounded border border-gray-300 bg-white px-2 py-1 text-sm disabled:opacity-50';
  return (
    <section aria-label="选择已有文章" className="border-b border-gray-200 bg-gray-50 px-3 py-2">
      <div className="flex flex-wrap items-center gap-2">
        <select aria-label="文章目录" className={control} value={month} onChange={chooseMonth} disabled={opening || !months.length}>
          <option value="">选择目录</option>
          {months.map((item) => <option key={item}>{item}</option>)}
        </select>
        <select aria-label="文章文件" className={`${control} max-w-full sm:max-w-[32rem]`} value={filename} onChange={(e) => setFilename(e.target.value)} disabled={opening || listing || !files.length}>
          <option value="">选择文件</option>
          {files.map((item) => <option key={item}>{item}</option>)}
        </select>
        <button className={control} disabled={!filename || opening} onClick={open}>{opening ? '正在打开…' : '打开文章'}</button>
        <button className={control} onClick={onClose}>取消</button>
        {listing && <span role="status" className="text-gray-600">正在读取列表…</span>}
        {!listing && !error && month && !files.length && <span role="status" className="text-gray-600">此目录没有文章</span>}
      </div>
      {error && <p role="alert" className="m-0 pt-1 text-red-900">{error}</p>}
    </section>
  );
}
