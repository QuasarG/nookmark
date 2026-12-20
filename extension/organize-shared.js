// Shared by the MV3 worker and the new tab. Never hand raw Chrome nodes to the model.
function organizerPermission(baseUrl) {
  const endpoint = organizerEndpoint(baseUrl);
  return { origins: [endpoint.protocol + '//' + endpoint.hostname + '/*'] };
}

async function organizerConfig(storage) {
  const { organizerSettings: saved } = await storage.get('organizerSettings');
  if (!saved?.baseUrl || !saved.model) return null;
  const permission = organizerPermission(saved.baseUrl);
  if (!await chrome.permissions.contains(permission)) return null;
  return saved;
}

async function organizerSnapshot(api) {
  const tree = await api.getTree();
  const roots = [], records = [], folders = [], foldersByRoot = Object.create(null);
  let excluded = 0;
  function walk(node, rootId, path, blocked) {
    const locked = blocked || node.unmodifiable || node.folderType === 'managed';
    if (node.url) {
      if (locked || !organizerEligible(node.url)) { excluded++; return; }
      const title = node.title || '';
      const tags = [...title.matchAll(/(?:^|\s)#([\p{L}\p{N}_-]{1,32})|[【\[]([^】\]]{1,32})[】\]]/gu)]
        .slice(0, 4).map(m => m[1] || m[2]);
      records.push({ id: node.id, parentId: node.parentId, title, url: node.url, rootId, path, tags });
      return;
    }
    for (const child of node.children || []) {
      const next = child.url ? path : path.concat(child.title);
      if (!child.url && !locked && !child.unmodifiable && child.folderType !== 'managed') {
        folders.push(next);
        foldersByRoot[rootId].push(next);
      }
      walk({ ...child, parentId: node.id }, rootId, next, locked);
    }
  }
  for (const root of tree[0]?.children || []) {
    if (root.url || root.unmodifiable || root.folderType === 'managed') continue;
    roots.push({ id: root.id, title: root.title });
    foldersByRoot[root.id] = [];
    walk(root, root.id, [], false);
  }
  return { roots, records, folders, foldersByRoot, excluded };
}
