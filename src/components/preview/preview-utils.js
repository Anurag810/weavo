/** Cheap builder-tree fingerprint for preview remounts (avoids JSON.stringify on full schema). */
export function builderRevision(nodes) {
  const parts = [];
  const walk = (list) => {
    for (const node of list ?? []) {
      parts.push(node.id, node.type, node.text ?? "");
      if (node.props) {
        for (const key of Object.keys(node.props).sort()) {
          parts.push(key, String(node.props[key]));
        }
      }
      walk(node.children);
    }
  };
  walk(nodes);
  return parts.join("\0");
}
