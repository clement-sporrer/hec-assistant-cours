// Lecture CSV (RFC 4180) : virgules, guillemets doublés, retours à la ligne dans une cellule entre guillemets.
export function lireCsv(texte: string): string[][] {
  const lignes: string[][] = [];
  let ligne: string[] = [];
  let cellule = "";
  let estEntreGuillemets = false;
  const source = texte.replace(/^\uFEFF/, "");
  for (let i = 0; i < source.length; i++) {
    const car = source[i];
    if (estEntreGuillemets) {
      if (car === '"' && source[i + 1] === '"') {
        cellule += '"';
        i++;
      } else if (car === '"') estEntreGuillemets = false;
      else cellule += car;
      continue;
    }
    if (car === '"') estEntreGuillemets = true;
    else if (car === ",") {
      ligne.push(cellule);
      cellule = "";
    } else if (car === "\n" || car === "\r") {
      if (car === "\r" && source[i + 1] === "\n") i++;
      lignes.push([...ligne, cellule]);
      ligne = [];
      cellule = "";
    } else cellule += car;
  }
  if (cellule !== "" || ligne.length > 0) lignes.push([...ligne, cellule]);
  return lignes;
}
