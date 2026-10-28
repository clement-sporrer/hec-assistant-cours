// Un réglage du parcours : intitulé, aide facultative, contrôle.
export function Champ({
  titre,
  aide,
  children,
}: {
  titre: string;
  aide?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-3">
      <div>
        <h2 className="text-base font-semibold text-primary">{titre}</h2>
        {aide && <p className="mt-0.5 text-sm text-muted-foreground">{aide}</p>}
      </div>
      {children}
    </section>
  );
}
