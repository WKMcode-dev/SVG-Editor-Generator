import { inspectSelection, type Inspection } from '../domain/developer-inspection';
import type { Shape } from '../domain/models';
import { desktopBridge } from '../infrastructure/desktop-bridge';

export function createDeveloperPanel(
  getState: () => { shapes: Shape[]; selectedIds: ReadonlySet<string> },
) {
  const panel = document.getElementById('developerPanel')!;
  const mode = document.getElementById('developerMode')!;
  const design = document.getElementById('designMode')!;
  const output = document.getElementById('developerCode') as HTMLTextAreaElement;
  const format = document.getElementById('developerFormat') as HTMLSelectElement;
  const copy = document.getElementById('developerCopy') as HTMLButtonElement;
  const download = document.getElementById('developerDownload') as HTMLButtonElement;
  const status = document.getElementById('developerStatus')!;
  let inspection: Inspection | null = null;
  let active = false;
  let revision = 0;
  function code() {
    if (!inspection?.layers.length) return '';
    return format.value === 'css'
      ? inspection.css
      : format.value === 'tokens'
        ? inspection.tokens
        : inspection.svg;
  }
  function render() {
    if (!active) return;
    revision++;
    const state = getState();
    inspection = inspectSelection(state.shapes, state.selectedIds);
    const title = document.getElementById('developerTitle')!;
    title.textContent =
      inspection.layers.length === 1
        ? inspection.layers[0].name
        : `${inspection.layers.length} camadas visíveis`;
    const metrics = document.getElementById('developerMetrics')!;
    metrics.replaceChildren();
    if (inspection.bounds) {
      for (const [label, value] of Object.entries(inspection.bounds)) {
        const dt = document.createElement('dt');
        dt.textContent = (
          { x: 'X', y: 'Y', width: 'Largura', height: 'Altura' } as Record<string, string>
        )[label];
        const dd = document.createElement('dd');
        dd.textContent = `${Number(value.toFixed(2))} px`;
        metrics.append(dt, dd);
      }
    }
    const layers = document.getElementById('developerLayers')!;
    layers.replaceChildren();
    for (const item of inspection.layers) {
      const row = document.createElement('p');
      row.textContent = `${item.name} · ${item.type}\nPreenchimento ${item.fill} · Borda ${item.stroke}\nOpacidade ${Math.round(item.opacity * 100)}%`;
      layers.append(row);
    }
    const spacing = document.getElementById('developerSpacing')!;
    spacing.textContent = inspection.spacing
      ? `X: ${inspection.spacing.horizontal} px · Y: ${inspection.spacing.vertical} px. Valores negativos indicam sobreposição dos limites nesse eixo.`
      : 'Selecione duas camadas para medir os intervalos nos eixos X e Y.';
    document.getElementById('developerNotes')!.textContent = inspection.notes.join('\n\n');
    output.value = code();
    copy.disabled = download.disabled = !inspection.layers.length;
    status.textContent = inspection.layers.length
      ? 'Inspeção local · sem assinatura'
      : 'Selecione uma camada visível no canvas ou na lista.';
  }
  function setActive(value: boolean) {
    active = value;
    document.body.classList.toggle('developer-open', active);
    panel.hidden = !active;
    mode.setAttribute('aria-pressed', String(active));
    design.setAttribute('aria-pressed', String(!active));
    mode.classList.toggle('active', active);
    design.classList.toggle('active', !active);
    render();
  }
  mode.onclick = () => setActive(true);
  design.onclick = () => setActive(false);
  format.onchange = () => {
    output.value = code();
    status.textContent = 'Código atualizado.';
  };
  copy.onclick = async () => {
    const currentRevision = revision;
    try {
      await desktopBridge.copy(code());
      if (revision === currentRevision) status.textContent = 'Copiado.';
    } catch {
      output.focus();
      output.select();
      status.textContent = 'Código selecionado. Use Ctrl+C ou Command+C para copiar.';
    }
  };
  download.onclick = async () => {
    const content = code();
    const kind = format.value;
    const currentRevision = revision;
    try {
      const saved = await desktopBridge.save(
        content,
        kind === 'tokens' ? 'selection.tokens.json' : `selection.${kind}`,
        kind === 'svg' ? 'image/svg+xml' : kind === 'css' ? 'text/css' : 'application/json',
      );
      if (revision === currentRevision)
        status.textContent = saved ? 'Arquivo exportado.' : 'Exportação cancelada.';
    } catch {
      status.textContent = 'Não foi possível exportar. Você pode copiar o código.';
    }
  };
  return { render };
}
