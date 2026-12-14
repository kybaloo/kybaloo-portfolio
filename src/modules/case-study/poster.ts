/** Largeur de chaque signe en cadratins : Archivo 800, largeur 104 %, approche de -0,055 em. */
const WIDTHS: Record<number, string> = {
  0.16: ' ',
  0.25: "'’ijl",
  0.3: '.-I',
  0.36: 'frt',
  0.51: 'z',
  0.55: 'svy',
  0.59: '17aceghknuxàçèéJL',
  0.61: '02345689bdopq+F',
  0.68: 'EPSTZ',
  0.73: 'ABCDRVXY',
  0.76: 'HKNU',
  0.8: '&GOQ',
  0.92: 'mwM',
};
/** Pour un signe inconnu : le plus large de tous. */
const WIDEST = 0.96;

/**
 * Largeur d'un nom écrit en affiche, en cadratins : la feuille de style en tire la plus grande
 * taille où il tient sur une ligne. Estimée, car le serveur ne mesure pas le texte.
 */
export function posterEms(name: string): number {
  const widthOf = (sign: string) =>
    Number(Object.entries(WIDTHS).find(([, signs]) => signs.includes(sign))?.[0] ?? WIDEST);
  return Number([...name].reduce((sum, sign) => sum + widthOf(sign), 0).toFixed(2));
}
