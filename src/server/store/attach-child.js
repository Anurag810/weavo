function schemaRefId(node) {
  return node?.props?.schema ?? node?.props?.schemaId ?? node?.props?.ref ?? null;
}

/**
 * Insert a SchemaRef for `childId` into a page tree.
 * Prefers the first Main children list, and sits ahead of shared-footer.
 * Returns true when the tree changed.
 */
export function attachChildRef(schema, childId) {
  if (!schema || typeof schema !== "object" || !childId) return false;

  const lists = [];
  if (Array.isArray(schema.children)) {
    const main = schema.children.find((node) => node?.type === "Main" && Array.isArray(node.children));
    if (main) lists.push(main.children);
    lists.push(schema.children);
  }

  const target = lists[0];
  if (!target) return false;

  if (target.some((node) => node?.type === "SchemaRef" && schemaRefId(node) === childId)) {
    return false;
  }

  const ref = { type: "SchemaRef", props: { schema: childId } };
  const footerIndex = target.findIndex(
    (node) => node?.type === "SchemaRef" && schemaRefId(node) === "shared-footer"
  );

  if (footerIndex >= 0) target.splice(footerIndex, 0, ref);
  else target.push(ref);

  return true;
}
