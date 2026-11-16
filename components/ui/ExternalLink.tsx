/**
 * Lien sortant (Wahapedia), ouvert dans un nouvel onglet pour ne pas perdre la saisie en
 * cours. Sans adresse, le texte est rendu tel quel : l'appelant n'a pas à distinguer les
 * deux cas.
 */
export function ExternalLink({
  href,
  title = "Ouvrir sur Wahapedia",
  children,
}: {
  href: string | null | undefined;
  title?: string;
  children: React.ReactNode;
}) {
  if (!href) {
    return <>{children}</>;
  }
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="link-body-emphasis link-underline-opacity-25 link-underline-opacity-100-hover"
      title={title}
    >
      {children}
      <span aria-hidden="true"> ↗</span>
    </a>
  );
}
