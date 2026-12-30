import { areaGroups, inPlace } from '../lib/areas';
import { useLanguage } from '../lib/language';

// The choices inside an area list. With `used`, only places that have listings.
export default function AreaOptions({ used }: { used?: string[] }) {
  const { t, label } = useLanguage();
  return <>{areaGroups.map(group => {
    const shown = used ? group.areas.filter(x => used.includes(x)) : group.areas;
    return shown.length > 0 && <optgroup key={group.name} label={label(group.name)}>
      {used && <option value={group.name}>{t('All of {place}', { place: label(group.name) })} ({used.filter(x => inPlace(x, group.name)).length})</option>}
      {shown.map(x => <option key={x} value={x}>{label(x)}{used && ` (${used.filter(y => y === x).length})`}</option>)}
    </optgroup>;
  })}</>;
}
