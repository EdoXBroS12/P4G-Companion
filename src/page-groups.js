// Print each chapter on its own pages. Minimise page count first and then
// balance the remaining space so a long chapter does not end on one lonely card.
export function pageGroups(heights, available) {
  const best = [{pages:0,cost:0}];
  for (let end=1;end<=heights.length;end++) {
    let used=0, selected=null;
    for (let start=end-1;start>=0;start--) {
      used+=heights[start];
      if (used>available && start<end-1) break;
      const pages=best[start].pages+1, cost=best[start].cost+(available-used)**2;
      if (!selected || pages<selected.pages || (pages===selected.pages && cost<selected.cost)) {
        selected={pages,cost,start};
      }
    }
    best.push(selected);
  }
  const groups=[];
  for(let end=heights.length;end>0;) {
    const start=best[end].start;
    groups.unshift([start,end]);end=start;
  }
  return groups;
}
