import React from "react";
import { ComponentMap } from "../../components";
import { bindListeners } from "../events/event-handlers";
import { getScope, resolveDeep, resolveTemplate } from "./template.js";

export { validateSchema, validateNode } from "./validate-schema.js";

const MAX_SCHEMA_REF_DEPTH = 5;

/**
 * Resolve a SchemaRef node to the referenced child schema tree.
 * Uses context.schemas (resolved weave map) — weave-local only.
 */
function resolveSchemaRefNode(node, key, context) {
  const refId = node.props?.schema ?? node.props?.schemaId ?? node.props?.ref;
  const depth = context._schemaRefDepth ?? 0;
  const visited = context._schemaRefVisited ?? new Set();

  if (!refId) {
    console.warn("[Weavo] SchemaRef requires props.schema");
    return null;
  }

  if (depth >= MAX_SCHEMA_REF_DEPTH) {
    console.warn(`[Weavo] SchemaRef max depth (${MAX_SCHEMA_REF_DEPTH}) exceeded at "${refId}"`);
    return (
      <div key={key} className="weavo-schema-ref-error">
        SchemaRef depth exceeded
      </div>
    );
  }

  if (visited.has(refId)) {
    console.warn(`[Weavo] SchemaRef cycle detected at "${refId}"`);
    return (
      <div key={key} className="weavo-schema-ref-error">
        SchemaRef cycle: {refId}
      </div>
    );
  }

  const entry = context.schemas?.[refId];
  const childTree = entry?.schema ?? entry;

  if (!childTree || typeof childTree !== "object") {
    console.warn(`[Weavo] SchemaRef unknown schema "${refId}" in active weave`);
    return (
      <div key={key} className="weavo-schema-ref-error">
        Unknown schema: {refId}
      </div>
    );
  }

  const nextVisited = new Set(visited);
  nextVisited.add(refId);

  const childContext = {
    ...context,
    _schemaRefDepth: depth + 1,
    _schemaRefVisited: nextVisited,
  };

  // Child files are usually a Section (or fragment root), not a full Page.
  return renderNode(childTree, `${key}::${refId}`, childContext);
}

export function renderNode(node, key = "weavo", context = {}) {
  if (node == null) return null;

  const scope = getScope(context);

  if (typeof node === "string") {
    return <React.Fragment key={key}>{scope ? resolveTemplate(node, scope) : node}</React.Fragment>;
  }

  if (Array.isArray(node)) {
    return node.map((child, index) => renderNode(child, `${key}-${index}`, context));
  }

  const { type, props = {}, styles = {}, children, listeners: rootListeners = {} } = node;

  if (type === "SchemaRef") {
    return resolveSchemaRefNode(node, key, context);
  }

  const { listeners: propListeners = {}, ...componentProps } = props;
  const listeners = { ...rootListeners, ...propListeners };

  const Component = ComponentMap[type] || type;

  let renderedChildren = null;

  if (Array.isArray(children)) {
    renderedChildren = children.map((child, i) =>
      renderNode(child, `${key}-${i}`, context)
    );
  } else if (typeof children === "string") {
    renderedChildren = scope ? resolveTemplate(children, scope) : children;
  } else if (children && typeof children === "object") {
    renderedChildren = renderNode(children, `${key}-0`, context);
  }

  const resolvedProps = scope ? resolveDeep(componentProps, scope) : componentProps;
  const resolvedStyles = scope ? resolveDeep(styles, scope) : styles;

  const boundProps = bindListeners(resolvedProps, listeners, context);
  const mergedStyle = { ...resolvedProps.style, ...resolvedStyles };

  return (
    <Component {...boundProps} style={mergedStyle} key={key}>
      {renderedChildren}
    </Component>
  );
}
