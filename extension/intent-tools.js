// Pure adapters. URLs exist only in the caller's draft until the user confirms a destination.
function intentTools(input, lang = 'zh') {
  const tr = (zh, en) => lang === 'zh' ? zh : en;
  const text = typeof input === 'string' ? input.trim() : '';
  const items = [];
  const result = (kind, label) => ({ kind, label, items });
  const blocked = warning => ({ ...result('text', tr('文本', 'Text')), warning });
  if (!text) return result('empty', tr('常用', 'Favorites'));

  // Never silently truncate a prompt or attach a whole log to a query string.
  if (text.length > 4000 || new URLSearchParams({ q: text }).toString().length > 7000) {
    return blocked(tr('内容太长，请选取一小段再试。', 'Select a shorter excerpt to continue.'));
  }

  // Best-effort guardrails, not a replacement for showing where a paste will go.
  const credential = /(?:\b(?:api[_-]?key|password|passwd|secret|(?:access|refresh|id)[_-]?token|token|authorization|cookie|session(?:[_-]?id)?|x-(?:amz|goog)-signature)|密码|密钥|令牌)["']?\s*[:=：]\s*\S/i;
  const keyMaterial = /\bbearer\s+\S+|-----BEGIN [A-Z ]*PRIVATE KEY-----|\b(?:sk-|gh[pousr]_|github_pat_|xox[baprs]-)[\w-]{12,}|\bAKIA[A-Z0-9]{16}\b|\beyJ[\w-]+\.[\w-]+\.[\w-]+/i;
  const sensitive = () => blocked(tr('可能含有密码或密钥，请先移除敏感信息。', 'Remove possible passwords or credentials first.'));
  if (credential.test(text) || keyMaterial.test(text) || /:\/\/[^/\s?#]+:[^/\s?#]+@/.test(text)) return sensitive();

  function add(key, label, detail, base, params = {}) {
    const url = new URL(base);
    for (const [name, value] of Object.entries(params)) url.searchParams.set(name, value);
    if (!items.some(item => item.url === url.href)) {
      items.push({ key, label, detail, url: url.href, host: url.hostname, shares: true });
    }
  }
  const google = (q, detail) => add('google', 'Google', detail, 'https://www.google.com/search', { q });
  const ask = (detail, instruction) => add('chatgpt', 'ChatGPT', detail, 'https://chatgpt.com/', { q: instruction + '\n\n' + text });

  const unsafe = () => blocked(tr('请使用完整的 HTTP 或 HTTPS 网址。', 'Use a full HTTP or HTTPS URL.'));
  const prefix = text.replace(/[\t\r\n]/g, '');
  if (/^(?:https?:|[a-z][\w+.-]*:\/\/|(?:javascript|data|blob|file|mailto|about|tel|vbscript):|\/\/)/i.test(prefix)) {
    if (!/^https?:\/\/[^/\\]/i.test(text) || /[\s\\\u0000-\u001f\u007f]/.test(text)) return unsafe();
    let url;
    try { url = new URL(text); } catch { return unsafe(); }
    if (url.username || url.password || credential.test(url.searchParams.toString())) return sensitive();
    const [, owner, name, page] = url.pathname.split('/');
    const repo = name?.replace(/\.git$/i, '');
    const reserved = /^(?:orgs|users|settings|topics|collections|marketplace|features|sponsors|search|notifications|login|trending|explore|enterprise|organizations|codespaces|apps|new|site)$/i;
    if (url.hostname === 'github.com' && !url.port && /^[\w-]+$/.test(owner) &&
        !reserved.test(owner) && repo && !/^\.+$/.test(repo) && /^[\w.-]+$/.test(repo)) {
      const root = 'https://github.com/' + owner + '/' + repo;
      add('github-repo', 'GitHub', tr('查看仓库', 'Repository'), root);
      add('github-issues', 'Issues', tr('查看问题', 'Open issues'), root + '/issues');
      add('github-pulls', 'Pull requests', tr('查看合并请求', 'Review changes'), root + '/pulls');
      add('github-releases', 'Releases', tr('查看版本', 'Releases'), root + '/releases');
      add('github-actions', 'Actions', tr('查看构建', 'Workflow runs'), root + '/actions');
      if (page || url.hash || url.search) add('open', tr('原链接', 'Original'), tr('打开原页面', 'Open original'), text);
      return result('github', tr('GitHub 仓库', 'GitHub repository'));
    }

    add('open', tr('原链接', 'Open link'), tr('打开页面', 'Visit page'), text);
    add('home', tr('网站首页', 'Home'), tr('回到首页', 'Visit home'), url.origin);
    // Search only by domain. Exclude IPs, single-label hosts and common local suffixes.
    if (/\.[a-z]{2,}$/i.test(url.hostname) && !/\.(?:local|internal|localhost|lan|home|test|invalid|example)$/i.test(url.hostname)) {
      google('site:' + url.hostname, tr('站内搜索', 'Search site'));
    }
    return result('url', tr('网址', 'Link'));
  }

  const errorLine = text.split(/\r?\n/).find(line =>
    /\b(?:\w+(?:error|exception)|uncaught|unhandledpromiserejection|EACCES|ENOENT|ECONNREFUSED|EADDRINUSE|ETIMEDOUT|ERR_[\w_]+|failed to fetch|cannot read propert(?:y|ies)|segmentation fault)\b|^\s*(?:error|exception|panic|fatal)[:：\s]|\b(?:HTTP(?:\/[\d.]+)?\s+)?(?:404 not found|403 forbidden|500 internal server error|502 bad gateway)\b|报错|错误[:：]|异常[:：]|无法读取/i.test(line));
  const code = /^\s*(?:```|(?:const|let|var)\s+[\w$]+\s*=|(?:async\s+)?(?:function|class|def)\s+\w+|(?:import|export|from)\s+\S+\s+|#include\s*[<"]|select\s+.+\s+from\s+|[\[{]\s*"[\w-]+"\s*:|<[\w-]+[\s>])|=>\s*[{(]/im.test(text);
  const error = !!errorLine || /^Traceback \(most recent call last\)/i.test(text);
  if (error || code) {
    // Search for a single diagnostic instead of sending the entire stack trace to every site.
    const query = (errorLine || text).trim().split('\n')[0];
    if (error) ask(tr('分析报错', 'Explain error'), tr('请解释下面的报错，给出可能原因、最小修复和验证步骤。', 'Explain this error, suggest a minimal fix and show how to verify it.'));
    else ask(tr('解释代码', 'Explain code'), tr('请解释这段代码的用途，指出值得关注的边界情况。', 'Explain this code and highlight edge cases.'));
    add('github', 'GitHub', error ? tr('查找相关问题', 'Search issues') : tr('搜索代码', 'Search code'),
      'https://github.com/search', { q: query, type: error ? 'issues' : 'code' });
    add('stackoverflow', 'Stack Overflow', tr('查找解法', 'Find answers'), 'https://stackoverflow.com/search', { q: query });
    google(query, tr('搜索网页', 'Search web'));
    return error ? result('error', tr('报错信息', 'Error')) : result('code', tr('代码', 'Code'));
  }

  const english = /[a-z]/i.test(text) && !/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u.test(text);
  add('translate', tr('谷歌翻译', 'Translate'), english ? tr('译成中文', 'To Chinese') : tr('译成英文', 'To English'),
    'https://translate.google.com/', { sl: 'auto', tl: english ? 'zh-CN' : 'en', text, op: 'translate' });
  ask(tr('润色文字', 'Polish text'), tr('请保持原文语言和含义，润色以下文字。', 'Polish this text while keeping the original language and meaning.'));
  google(text, tr('搜索网页', 'Search web'));
  add('source', tr('查找出处', 'Find source'), tr('精确匹配', 'Exact match'), 'https://www.google.com/search', { q: '"' + text + '"' });
  return english ? result('english', tr('英文', 'English')) : result('text', tr('文本', 'Text'));
}
