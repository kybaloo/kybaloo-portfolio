import {
  hasPhoneVariant,
  PHONE_MEDIA,
  ribbonShape,
  ribbonUrl,
  SHAPES,
  type RibbonLayer,
  type RibbonTone,
} from './ribbon';

interface Props {
  /** Nom du ruban : voir `ribbonUrl` pour le schéma des fichiers. */
  name: string;
  tone?: RibbonTone;
  /** Absent : le ruban entier. `back` passe derrière le titre, `front` devant. */
  layer?: RibbonLayer;
  /** Posée sur l'image elle-même. */
  className?: string;
  loading?: 'lazy' | 'eager';
  fetchPriority?: 'high' | 'low' | 'auto';
}

/**
 * Image décorative du ruban. Largeur et hauteur évitent tout décalage à l'affichage.
 * Sous 820 px, le navigateur prend seul la version à moins de fils, quand elle existe.
 */
export function RibbonImage({
  name,
  tone,
  layer,
  className,
  loading = 'lazy',
  fetchPriority,
}: Props) {
  const {width, height} = SHAPES[ribbonShape(name)];
  const image = (
    // Un SVG déjà calculé, décoratif et sans variante de taille : next/image n'apporterait rien.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={ribbonUrl(name, {tone, layer})}
      alt=""
      width={width}
      height={height}
      decoding="async"
      loading={loading}
      fetchPriority={fetchPriority}
      className={className}
    />
  );
  if (!hasPhoneVariant(name)) return image;
  return (
    // `display: contents` : l'image reste placée par son propre style, comme sans <picture>.
    // `hidden` : sinon <source> deviendrait, dans une grille, une case vide de plus.
    <picture style={{display: 'contents'}}>
      <source hidden media={PHONE_MEDIA} srcSet={ribbonUrl(name, {tone, layer, phone: true})} />
      {image}
    </picture>
  );
}
