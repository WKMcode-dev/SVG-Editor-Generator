import type { Bounds } from './models';

export interface LayoutAxis {
  mode: 'hug' | 'fixed';
  size: number;
}

export interface LayoutChild {
  width: number;
  height: number;
  fillWidth: boolean;
  fillHeight: boolean;
}

export interface AutoLayoutOptions {
  direction: 'horizontal' | 'vertical';
  gap: number;
  padding: number;
  width: LayoutAxis;
  height: LayoutAxis;
  alignment: 'start' | 'center' | 'end';
}

/** Resolve a flat stack in local coordinates. Fill on a hugging axis fixes that axis. */
export function autoLayout(children: LayoutChild[], options: AutoLayoutOptions) {
  const { gap, padding, direction, alignment } = options;
  const horizontal = direction === 'horizontal';
  const width = resolveAxis(
    children.map((c) => c.width),
    children.map((c) => c.fillWidth),
    options.width,
    horizontal,
  );
  const height = resolveAxis(
    children.map((c) => c.height),
    children.map((c) => c.fillHeight),
    options.height,
    !horizontal,
  );
  let cursor = padding;
  const boxes: Bounds[] = children.map((_, i) => {
    const w = width.children[i];
    const h = height.children[i];
    const free = horizontal ? height.size - 2 * padding - h : width.size - 2 * padding - w;
    const cross = padding + free * (alignment === 'center' ? 0.5 : alignment === 'end' ? 1 : 0);
    const box = {
      x: horizontal ? cursor : cross,
      y: horizontal ? cross : cursor,
      width: w,
      height: h,
    };
    cursor += (horizontal ? w : h) + gap;
    return box;
  });
  return {
    boxes,
    width: width.size,
    height: height.size,
    widthMode: width.mode,
    heightMode: height.mode,
  };

  function resolveAxis(sizes: number[], fill: boolean[], axis: LayoutAxis, main: boolean) {
    const spacing = main ? gap * Math.max(0, sizes.length - 1) : 0;
    const natural = main ? sizes.reduce((sum, size) => sum + size, 0) : Math.max(0, ...sizes);
    const count = fill.filter(Boolean).length;
    const mode = count ? 'fixed' : axis.mode;
    const size = axis.mode === 'hug' ? natural + spacing + 2 * padding : axis.size;
    const fixed = main ? sizes.reduce((sum, value, i) => sum + (fill[i] ? 0 : value), 0) : 0;
    const share = Math.max(1, (size - 2 * padding - spacing - fixed) / (main ? count || 1 : 1));
    return { mode, size, children: sizes.map((value, i) => (fill[i] ? share : value)) };
  }
}

export function validAutoLayout(value: unknown): value is AutoLayoutOptions {
  if (!value || typeof value !== 'object') return false;
  const v = value as Partial<AutoLayoutOptions>;
  const dimension = (n: unknown, min: number) =>
    typeof n === 'number' && Number.isFinite(n) && n >= min && n <= 2000000;
  const axis = (a?: LayoutAxis) => !!a && ['fixed', 'hug'].includes(a.mode) && dimension(a.size, 1);
  return (
    (v.direction === 'horizontal' || v.direction === 'vertical') &&
    (v.alignment === 'start' || v.alignment === 'center' || v.alignment === 'end') &&
    dimension(v.gap, 0) &&
    dimension(v.padding, 0) &&
    axis(v.width) &&
    axis(v.height)
  );
}
