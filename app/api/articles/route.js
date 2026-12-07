import { getSession, json } from '@/lib/session';
import { GitHubError, gh, getTreeEntries, getBranchHead, isArticleFilename, isEditableArticle, MONTH_DIR } from '@/lib/notebook-github';

export const dynamic = 'force-dynamic';

export async function GET(request) {
  const session = await getSession();
  if (!session) return json({ error: 'unauthorized' }, 401);

  const { searchParams } = new URL(request.url);
  const month = searchParams.get('month');
  const filename = searchParams.get('filename');
  if ((month !== null && !MONTH_DIR.test(month)) || (filename !== null && (!month || !isArticleFilename(filename)))) {
    return json({ error: '文章路径不合法' }, 400);
  }

  try {
    const token = session.token;
    const { baseTreeSha } = await getBranchHead(token);
    const root = await getTreeEntries(token, baseTreeSha);
    const dirs = root.filter((entry) => entry.type === 'tree' && MONTH_DIR.test(entry.path));
    if (month === null) {
      const months = dirs.map((entry) => entry.path).sort((a, b) => b.localeCompare(a, undefined, { numeric: true }));
      return json({ months });
    }

    const dir = dirs.find((entry) => entry.path === month);
    if (!dir) return json({ error: '目录不存在，请重新选择' }, 404);
    const files = (await getTreeEntries(token, dir.sha)).filter(isEditableArticle);
    if (filename === null) return json({ files: files.map((entry) => entry.path) });

    const file = files.find((entry) => entry.path === filename);
    if (!file) return json({ error: '文章不存在，请重新选择' }, 404);
    const blob = await gh(token, `/git/blobs/${file.sha}`);
    if (blob.encoding !== 'base64' || typeof blob.content !== 'string') {
      return json({ error: 'GitHub 未返回文章原文' }, 503);
    }
    return json({ content: Buffer.from(blob.content, 'base64').toString('utf8'), sha: file.sha });
  } catch (e) {
    if (e instanceof GitHubError) return json({ error: e.message }, e.status);
    console.error('Failed to read articles', e);
    return json({ error: '读取文章失败' }, 500);
  }
}
