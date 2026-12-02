import type { Bounds, Shape } from './models';
import * as G from './geometry';
import { descendants, effectiveHidden } from './boolean-groups';
import { selectionBounds } from './selection-transforms';

export interface Inspection {
  bounds: Bounds | null;
  layers: {
    id: string;
    name: string;
    type: string;
    bounds: Bounds;
    fill: string;
    stroke: string;
    opacity: number;
  }[];
  spacing: { horizontal: number; vertical: number } | null;
  svg: string;
  css: string;
  tokens: string;
  notes: string[];
}

/** Inspect visible selected layers without changing the editable document. */
export function inspectSelection(shapes: Shape[], selectedIds: ReadonlySet<string>): Inspection {
  const selected = shapes.filter((s) => selectedIds.has(s.id) && !effectiveHidden(shapes, s));
  const roots = selected.filter(
    (s) =>
      !selected.some(
        (other) =>
          other.id !== s.id && descendants(shapes, other.id).some((child) => child.id === s.id),
      ),
  );
  const layers = roots.map((s) => ({
    id: s.id,
    name: s.name,
    type: s.type,
    bounds: G.bounds(s),
    fill: s.noFill ? 'none' : s.fill,
    stroke: s.noStroke ? 'none' : s.stroke,
    opacity: s.opacity / 100,
  }));
  const bounds = selectionBounds(roots);
  const exported = roots.flatMap((s) => {
    const root = { ...s };
    delete root.booleanParent;
    return [root, ...descendants(shapes, s.id)];
  });
  const svg = roots.length ? G.svg(exported.filter((s) => !s.booleanEmpty || s.booleanParent)) : '';
  const box = G.exportBounds(exported);
  const css = roots.length
    ? [
        '/* Caixa do SVG exportado, incluindo contorno e margem dos efeitos. */',
        '.design-asset {',
        '  display: block;',
        `  width: ${box.width}px;`,
        `  height: ${box.height}px;`,
        '  max-width: 100%;',
        '  object-fit: contain;',
        '}',
        '/* Aplique a um <img src="selection.svg" class="design-asset" alt="…">. */',
      ].join('\n')
    : '';
  const values = [
    ...new Set(layers.flatMap((s) => [s.fill, s.stroke]).filter((c) => c !== 'none')),
  ].sort();
  const tokens = JSON.stringify(
    {
      color: Object.fromEntries(
        values.map((value, i) => [`selection-${i + 1}`, { $type: 'color', $value: value }]),
      ),
    },
    null,
    2,
  );
  let spacing: Inspection['spacing'] = null;
  if (layers.length === 2) {
    const [a, b] = layers.map((s) => s.bounds);
    spacing = {
      horizontal: G.round(Math.max(a.x, b.x) - Math.min(a.x + a.width, b.x + b.width)),
      vertical: G.round(Math.max(a.y, b.y) - Math.min(a.y + a.height, b.y + b.height)),
    };
  }
  const notes = [
    'Medidas em unidades SVG (1 unidade = 1 px na escala 100%). Limites alinhados aos eixos, sem contorno.',
    'CSS dimensiona o recurso; curvas, recortes e efeitos permanecem no arquivo SVG. Não gera layout HTML nem componentes.',
    'Tokens são cores extraídas da seleção, sem vínculo automático com as camadas.',
  ];
  if (roots.some((s) => s.media?.mime.startsWith('video/')))
    notes.push('Vídeos usam foreignObject; use a exportação HTML para reprodução.');
  return { bounds, layers, spacing, svg, css, tokens, notes };
}
