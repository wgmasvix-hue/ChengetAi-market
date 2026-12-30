// Where businesses and items can be. The names are stored with each listing,
// so add new ones freely but do not rename or remove any.
export const areaGroups = [
  { name: 'Domboshava', areas: ['Showground', 'Mungate', 'Mverechena', 'Other Domboshava'] },
  { name: 'Harare', areas: ['City centre (CBD)', 'Avenues', 'Avondale', 'Belvedere', 'Borrowdale', 'Budiriro', 'Dzivarasekwa', 'Eastlea', 'Glen Norah', 'Glen View', 'Graniteside',
    'Greendale', 'Hatcliffe', 'Hatfield', 'Highfield', 'Highlands', 'Kambuzuma', 'Kuwadzana', 'Mabelreign', 'Mabvuku', 'Marlborough', 'Mbare', 'Mount Pleasant', 'Msasa', 'Mufakose',
    'Southerton', 'Tafara', 'Warren Park', 'Waterfalls', 'Westgate', 'Willowvale', 'Workington', 'Other Harare'] },
  { name: 'Near Harare', areas: ['Chitungwiza', 'Epworth', 'Norton', 'Ruwa'] },
];
export const areas = areaGroups.flatMap(x => x.areas);

const groupOf = (area: string) => areaGroups.find(x => x.areas.includes(area))?.name;

// A filter is '' for everywhere, a group such as "Harare", or one area.
export const isPlace = (place: string) => areas.includes(place) || areaGroups.some(x => x.name === place);
export const inPlace = (area: string, place: string) => !place || area === place || groupOf(area) === place;

// "Showground, Domboshava", "Avondale, Harare" or "Ruwa".
export function placeName(area: string) {
  const group = groupOf(area);
  if (!group || group === 'Near Harare') return area;
  return area === `Other ${group}` ? group : `${area}, ${group}`;
}
