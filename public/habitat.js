const special = {
  beach: [16], mountain: [17], badlands: [18], falls: [14], upland: [12],
  cave: [0, 2, 3, 19]
};
export function encounterTile(kind,tile){
  return tile===8 || (special[kind]||[]).includes(tile);
}
