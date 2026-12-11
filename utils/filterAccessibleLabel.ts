/** Keep the complete visible text in the accessible name, including selected values. */
export function filterAccessibleLabel(
  visibleLabel: string,
  language = 'da',
  filterTitle = visibleLabel,
): string {
  const prefix =
    language.toLowerCase().split(/[-_]/)[0] === 'da'
      ? 'Filtrér efter'
      : 'Filter';
  const label =
    filterTitle === visibleLabel
      ? visibleLabel
      : `${filterTitle}: ${visibleLabel}`;
  return `${prefix} ${label}`;
}
