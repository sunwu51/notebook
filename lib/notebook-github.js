export const REPO = process.env.GH_REPO || 'sunwu51/notebook';
export const BRANCH = process.env.GH_BRANCH || 'master';
export const MONTH_DIR = /^\d{2}\.\d{1,2}$/;

export function isArticleFilename(filename) {
  return typeof filename === 'string' && !filename.startsWith('.') && /^[^/\\]+\.mdx?$/.test(filename);
}

export function isEditableArticle(entry) {
  return entry.type === 'blob' && ['100644', '100755'].includes(entry.mode) && isArticleFilename(entry.path);
}

export class GitHubError extends Error {
  constructor(operation, message, upstreamStatus) {
    super(`${operation}：${message}`);
    this.operation = operation;
    this.upstreamStatus = upstreamStatus;
  }

  get status() {
    return this.upstreamStatus >= 400 && this.upstreamStatus < 500 ? this.upstreamStatus : 503;
  }
}

export async function gh(token, path, init = {}) {
  const operation = `GitHub ${init.method || 'GET'} ${path}`;
  let res;
  try {
    res = await fetch(`https://api.github.com/repos/${REPO}${path}`, {
      ...init,
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28',
        ...(init.body ? { 'Content-Type': 'application/json' } : {}),
      },
    });
  } catch (e) {
    throw new GitHubError(operation, `请求失败：${e.message}`);
  }
  const data = await res.json().catch(() => null);
  if (!res.ok || !data) {
    const requestId = res.headers.get('x-github-request-id');
    const ray = res.headers.get('cf-ray');
    const details = [
      `HTTP ${res.status}`,
      requestId && `GitHub 请求 ID ${requestId}`,
      ray && `上游 Cloudflare Ray ID ${ray}`,
    ].filter(Boolean).join('，');
    throw new GitHubError(operation, `${data?.message || 'GitHub 返回了非预期响应'}（${details}）`, res.status);
  }
  return data;
}

export async function getTreeEntries(token, sha) {
  const path = `/git/trees/${sha}`;
  const data = await gh(token, path);
  if (data.truncated || !Array.isArray(data.tree)) {
    throw new GitHubError(`GitHub GET ${path}`, '无法完整读取目录，请稍后再试');
  }
  return data.tree;
}

export async function getBranchHead(token) {
  const ref = await gh(token, `/git/ref/heads/${BRANCH}`);
  const headSha = ref.object.sha;
  const commit = await gh(token, `/git/commits/${headSha}`);
  return { headSha, baseTreeSha: commit.tree.sha };
}
