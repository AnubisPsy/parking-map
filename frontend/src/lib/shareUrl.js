// URL de un enlace compartido. El mapa lleva su vista (agrupación, fechas y grupo
// abierto) en la URL; se arma igual al crearlo y al copiarlo después desde "Mis enlaces".
const ROUTES = { report: 'report', tracks: 'recorrido' };

export function viewQuery(view) {
  if (!view) return '';
  const params = new URLSearchParams();
  if (view.groupBy && view.groupBy !== 'unit') params.set('groupBy', view.groupBy);
  if (view.from) params.set('from', view.from);
  if (view.to) params.set('to', view.to);
  if (view.open && view.open !== 'all') params.set('open', view.open);
  return params.toString();
}

export function shareUrl(share) {
  const base = `${window.location.origin}/${ROUTES[share.type] || 'map'}/${share.token}`;
  const qs = share.type === 'report' || share.type === 'tracks' ? '' : viewQuery(share.view);
  return qs ? `${base}?${qs}` : base;
}
