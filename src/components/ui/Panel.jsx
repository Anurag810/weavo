/**
 * Titled panel shell used by tools (playground, theme editor) and JSON schemas.
 */
export function Panel({
  title,
  children,
  as: Tag = "section",
  className = "",
  titleClassName = "",
  ...props
}) {
  const classes = ["weavo-panel", className].filter(Boolean).join(" ");
  const titleClasses = ["weavo-panel-title", titleClassName].filter(Boolean).join(" ");

  return (
    <Tag className={classes} {...props}>
      {title ? <h3 className={titleClasses}>{title}</h3> : null}
      {children}
    </Tag>
  );
}

export default Panel;
