import { autoLayout } from '../domain/auto-layout';
import { bounds, resize, round } from '../domain/geometry';
import type { Shape } from '../domain/models';
import { selectionBounds, translateSelection } from './layout-commands';

export function resolveGroupLayout(items: Shape[]) {
  const options = items[0]?.group?.layout;
  if (!options) return null;
  return autoLayout(
    items.map((shape) => {
      const box = bounds(shape);
      const scalable = box.width > 0 && box.height > 0;
      const open = shape.type === 'line' || shape.type === 'arrow';
      return {
        ...box,
        fillWidth: !!shape.group?.fillWidth && (scalable || open),
        fillHeight: !!shape.group?.fillHeight && (scalable || open),
      };
    }),
    options,
  );
}

export function reflowAutoLayouts(shapes: Shape[]) {
  const groups = new Map<string, Shape[]>();
  for (const shape of shapes) {
    if (!shape.group?.layout || shape.boolean || shape.booleanParent || shape.hidden) continue;
    const items = groups.get(shape.group.id) ?? [];
    items.push(shape);
    groups.set(shape.group.id, items);
  }
  for (const items of groups.values()) {
    if (items.some((shape) => shape.locked)) continue;
    const anchor = selectionBounds(items)!;
    const result = resolveGroupLayout(items)!;
    const left = Math.min(...result.boxes.map((box) => box.x));
    const top = Math.min(...result.boxes.map((box) => box.y));
    items.forEach((shape, i) => {
      const next = result.boxes[i];
      const before = bounds(shape);
      if (before.width !== round(next.width) || before.height !== round(next.height))
        resize(shape, round(next.width), round(next.height));
      const after = bounds(shape);
      const dx = round(anchor.x + next.x - left - after.x);
      const dy = round(anchor.y + next.y - top - after.y);
      if (dx || dy) translateSelection([shape], dx, dy);
    });
  }
}
