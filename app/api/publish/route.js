import { getSession, sameOrigin, json } from '@/lib/session';
import { compilePost } from '@/lib/compile-post.mjs';
import { BRANCH, REPO, GitHubError, gh, getTreeEntries, getBranchHead, isArticleFilename, isEditableArticle, MONTH_DIR } from '@/lib/notebook-github';

export const dynamic = 'force-dynamic';
export const maxDuration = 30;

export async function POST(request) {
  if (!sameOrigin(request)) return json({ error: 'forbidden' }, 403);
  const session = await getSession();
  if (!session) return json({ error: 'unauthorized' }, 401);

  const { month: requestedMonth, filename, content, message, originalSha = null } = await request.json();
  const month = String(requestedMonth ?? '');
  if (!MONTH_DIR.test(month)) return json({ error: '月份目录格式不对，应为 YY.MM' }, 400);
  if (!isArticleFilename(filename)) {
    return json({ error: '文件名不合法' }, 400);
  }
  if (typeof content !== 'string' || !content.trim()) return json({ error: '内容为空' }, 400);
  if (originalSha !== null && (typeof originalSha !== 'string' || !/^[a-f0-9]{40}$/.test(originalSha))) {
    return json({ error: '原始文件版本无效，请重新打开文章' }, 400);
  }

  // 发布前先编译一遍，语法错误就拦住，避免把 Vercel 构建搞挂
  try {
    await compilePost(content, month);
  } catch (e) {
    return json({ error: 'MDX 编译失败，未发布：\n' + String(e.message || e) }, 422);
  }

  const path = `${month}/${filename}`;
  try {
    const t = session.token;
    const { headSha, baseTreeSha } = await getBranchHead(t);
    const root = await getTreeEntries(t, baseTreeSha);
    const monthEntry = root.find((entry) => entry.path === month);
    if (monthEntry && monthEntry.type !== 'tree') {
      return json({ error: `${month} 已存在且不是目录` }, 409);
    }
    const entries = monthEntry ? await getTreeEntries(t, monthEntry.sha) : [];
    const existing = entries.find((entry) => entry.path === filename);
    if (originalSha === null && existing) {
      return json({ error: `${path} 已存在，请更改文件名或通过编辑入口更新` }, 409);
    }
    if (originalSha !== null && (!existing || !isEditableArticle(existing) || existing.sha !== originalSha)) {
      return json({ error: `${path} 已在 GitHub 上改动或删除。请复制保留当前改动，再重新打开文章核对` }, 409);
    }
    const blob = await gh(t, '/git/blobs', {
      method: 'POST',
      body: JSON.stringify({ content, encoding: 'utf-8' }),
    });
    const tree = await gh(t, '/git/trees', {
      method: 'POST',
      body: JSON.stringify({
        base_tree: baseTreeSha,
        tree: [{ path, mode: existing?.mode ?? '100644', type: 'blob', sha: blob.sha }],
      }),
    });
    const commit = await gh(t, '/git/commits', {
      method: 'POST',
      body: JSON.stringify({
        message: message || `✍️ ${originalSha === null ? path : `更新 ${path}`}`,
        tree: tree.sha,
        parents: [headSha],
      }),
    });
    // 非强制更新：期间若远端有新提交会失败，而不是覆盖
    await gh(t, `/git/refs/heads/${BRANCH}`, {
      method: 'PATCH',
      body: JSON.stringify({ sha: commit.sha, force: false }),
    });
    return json({ ok: true, path, sha: blob.sha, commitUrl: `https://github.com/${REPO}/commit/${commit.sha}` });
  } catch (e) {
    const ray = request.headers.get('cf-ray');
    if (e instanceof GitHubError) {
      console.error('Publish GitHub request failed', { ray, operation: e.operation, githubStatus: e.upstreamStatus });
      return json({ error: e.message }, e.status);
    }
    console.error('Publish failed', { ray, error: e });
    return json({ error: '发布服务发生内部错误' }, 500);
  }
}
