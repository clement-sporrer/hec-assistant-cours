import { coursSatisfaisant, type Regle } from "@/domain/direction/regles";

type Titres = Map<string, string>;

export function CodeCours({ code, titres }: { code: string; titres: Titres }) {
  return (
    <>
      <span className="chiffres font-semibold text-primary">{code}</span> {titres.get(code)}
    </>
  );
}

// Les cours qui satisfont la règle, reliés par « ou ».
export function CoursExiges({ regle, titres }: { regle: Regle; titres: Titres }) {
  return coursSatisfaisant(regle).map((code, i) => (
    <span key={code} className="block">
      {i > 0 && <span className="text-muted-foreground">ou </span>}
      <CodeCours code={code} titres={titres} />
    </span>
  ));
}
