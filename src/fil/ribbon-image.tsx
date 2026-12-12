import {ribbonShape, ribbonUrl, SHAPES, type RibbonLayer, type RibbonTone} from './ribbon';

interface Props {
  /** Nom du ruban : voir `ribbonUrl` pour le schéma des fichiers. */
  name: string;
  tone?: RibbonTone;
  /** Absent : le ruban entier. `back` passe derrière le titre, `front` devant. */
  layer?: RibbonLayer;
  className?: string;
}

/** Image décorative du ruban. Largeur et hauteur évitent tout décalage à l'affichage. */
export function RibbonImage({name, tone, layer, className}: Props) {
  const {width, height} = SHAPES[ribbonShape(name)];
  return (
    // Un SVG déjà calculé, décoratif et sans variante de taille : next/image n'apporterait rien.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={ribbonUrl(name, {tone, layer})}
      alt=""
      width={width}
      height={height}
      decoding="async"
      className={className}
    />
  );
}
