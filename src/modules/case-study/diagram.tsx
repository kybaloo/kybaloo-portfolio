import {cn} from 'cn';
import type {CSSProperties, ReactNode} from 'react';
import {
  BOX_HEIGHT,
  layoutDiagram,
  TEXT_SIZES,
  type DiagramLink,
  type DiagramNode,
  type DiagramPlan,
} from './diagram-layout';
import styles from './diagram.module.css';
import {Traced} from './traced';

export interface DiagramProps {
  /** Le schéma en toutes lettres, pour qui ne le voit pas. */
  label: string;
  caption: ReactNode;
  nodes: Record<string, DiagramNode>;
  links: readonly DiagramLink[];
  /** Dès 1200 px. */
  wide: DiagramPlan;
  /** En dessous. */
  tall: DiagramPlan;
}

/** Schéma annoté : des boîtes nommées, reliées par des faisceaux de fils. */
export function Diagram({label, caption, nodes, links, wide, tall}: DiagramProps) {
  return (
    <figure className="mt-12">
      <Traced>
        {/* Les deux dessins sont dans la page ; la feuille de style n'en montre qu'un. */}
        <Drawing way="wide" plan={wide} {...{label, nodes, links}} />
        <Drawing way="tall" plan={tall} {...{label, nodes, links}} />
      </Traced>
      <figcaption className="mt-6 max-w-[66ch] text-muted-foreground">{caption}</figcaption>
    </figure>
  );
}

function Drawing({
  way,
  plan,
  label,
  nodes,
  links,
}: Pick<DiagramProps, 'label' | 'nodes' | 'links'> & {way: 'wide' | 'tall'; plan: DiagramPlan}) {
  const drawing = layoutDiagram(plan, nodes, links);

  return (
    <svg
      role="img"
      aria-label={label}
      viewBox={`0 0 ${plan.width} ${plan.height}`}
      className={cn(styles.drawing, styles[way])}
      style={
        {
          '--title': TEXT_SIZES[way].title,
          '--note': TEXT_SIZES[way].note,
        } as unknown as CSSProperties
      }
    >
      {drawing.links.map(({id, paths}, step) => (
        <g key={id} className={styles.link} style={{'--step': step} as CSSProperties}>
          {paths.map((path) => (
            <path key={path} d={path} pathLength={1} />
          ))}
        </g>
      ))}
      {drawing.boxes.map(({id, node, x, y, width}) => (
        <g key={id}>
          <rect
            x={x}
            y={y}
            width={width}
            height={BOX_HEIGHT}
            className={cn(styles.box, node.decision && styles.decision)}
          />
          <text x={x + width / 2} y={y + (node.note ? 35 : 45)} className={styles.title}>
            {node.title}
          </text>
          {node.note && (
            <text x={x + width / 2} y={y + 59} className={cn(styles.note, styles.centered)}>
              {node.note}
            </text>
          )}
        </g>
      ))}
      {plan.notes?.map(([x, y, text]) => (
        <text key={`${x} ${y}`} x={x} y={y} className={styles.note}>
          {text}
        </text>
      ))}
    </svg>
  );
}
