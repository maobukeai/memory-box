import { Item, LocationNode } from './types.js';

export interface LocationTreeNode extends LocationNode {
  children: LocationTreeNode[];
  depth: number;
  directItemCount: number;
  totalItemCount: number;
  directValue: number;
  totalValue: number;
  path: LocationNode[];
}

export function buildLocationMap(locations: LocationNode[]): Map<string, LocationNode> {
  const map = new Map<string, LocationNode>();
  for (const loc of locations) {
    map.set(loc.id, loc);
  }
  return map;
}

export function getLocationChildren(
  locations: LocationNode[],
  parentId: string | null
): LocationNode[] {
  return locations
    .filter((loc) => (loc.parentId ?? null) === parentId)
    .sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name, 'zh-CN'));
}

export function getLocationPath(
  locations: LocationNode[],
  locationId: string | null | undefined
): LocationNode[] {
  if (!locationId) return [];
  const map = buildLocationMap(locations);
  const path: LocationNode[] = [];
  const visited = new Set<string>();
  let curr = map.get(locationId);
  while (curr && !visited.has(curr.id)) {
    visited.add(curr.id);
    path.unshift(curr);
    curr = curr.parentId ? map.get(curr.parentId) : undefined;
  }
  return path;
}

export function formatLocationPath(
  locations: LocationNode[],
  locationId: string | null | undefined,
  separator = ' › '
): string {
  const path = getLocationPath(locations, locationId);
  if (path.length === 0) return '未分配位置';
  return path.map((p) => p.name).join(separator);
}

export function getTopLevelLocation(
  locations: LocationNode[],
  locationId: string | null | undefined
): LocationNode | undefined {
  const path = getLocationPath(locations, locationId);
  return path[0];
}

export function getDescendantLocationIds(
  locations: LocationNode[],
  rootId: string,
  includeSelf = true
): string[] {
  const childrenByParent = new Map<string, string[]>();
  for (const loc of locations) {
    if (!loc.parentId) continue;
    const list = childrenByParent.get(loc.parentId) ?? [];
    list.push(loc.id);
    childrenByParent.set(loc.parentId, list);
  }

  const result: string[] = [];
  const visited = new Set<string>();
  const stack: string[] = [rootId];
  while (stack.length > 0) {
    const id = stack.pop()!;
    if (visited.has(id)) continue;
    visited.add(id);
    if (includeSelf || id !== rootId) {
      result.push(id);
    }
    const kids = childrenByParent.get(id);
    if (kids) {
      for (const kid of kids) stack.push(kid);
    }
  }
  return result;
}

export interface LocationAggregate {
  directItemCount: number;
  totalItemCount: number;
  directValue: number;
  totalValue: number;
  directChildCount: number;
  descendantLocationCount: number;
}

export function computeLocationAggregates(
  locations: LocationNode[],
  items: Item[],
  includeInactive = false
): Map<string, LocationAggregate> {
  const liveItems = items.filter((item) => !item.deletedAt);
  const activeItems = includeInactive
    ? liveItems
    : liveItems.filter((item) => item.status === 'in_stock' || item.status === 'lent');

  const directCountMap = new Map<string, number>();
  const directValueMap = new Map<string, number>();
  for (const item of activeItems) {
    directCountMap.set(item.locationId, (directCountMap.get(item.locationId) ?? 0) + 1);
    const val = (item.price ?? 0) * (item.quantity || 1);
    directValueMap.set(item.locationId, (directValueMap.get(item.locationId) ?? 0) + val);
  }

  const childrenMap = new Map<string, LocationNode[]>();
  for (const loc of locations) {
    if (!loc.parentId) continue;
    const list = childrenMap.get(loc.parentId) ?? [];
    list.push(loc);
    childrenMap.set(loc.parentId, list);
  }

  const result = new Map<string, LocationAggregate>();
  const visiting = new Set<string>();

  function dfs(locId: string): LocationAggregate {
    const cached = result.get(locId);
    if (cached) return cached;
    if (visiting.has(locId)) {
      return {
        directItemCount: 0,
        totalItemCount: 0,
        directValue: 0,
        totalValue: 0,
        directChildCount: 0,
        descendantLocationCount: 0,
      };
    }
    visiting.add(locId);

    const directItemCount = directCountMap.get(locId) ?? 0;
    const directValue = roundMoney(directValueMap.get(locId) ?? 0);
    const kids = childrenMap.get(locId) ?? [];

    let totalItemCount = directItemCount;
    let totalValue = directValue;
    let descendantLocationCount = kids.length;

    for (const kid of kids) {
      const sub = dfs(kid.id);
      totalItemCount += sub.totalItemCount;
      totalValue += sub.totalValue;
      descendantLocationCount += sub.descendantLocationCount;
    }

    visiting.delete(locId);
    const agg: LocationAggregate = {
      directItemCount,
      totalItemCount,
      directValue,
      totalValue: roundMoney(totalValue),
      directChildCount: kids.length,
      descendantLocationCount,
    };
    result.set(locId, agg);
    return agg;
  }

  for (const loc of locations) {
    dfs(loc.id);
  }
  return result;
}

export function buildLocationTree(
  locations: LocationNode[],
  items: Item[]
): LocationTreeNode[] {
  const aggMap = computeLocationAggregates(locations, items);
  const visited = new Set<string>();

  function build(parentId: string | null, depth: number, trail: LocationNode[]): LocationTreeNode[] {
    const nodes = getLocationChildren(locations, parentId);
    const output: LocationTreeNode[] = [];
    for (const node of nodes) {
      if (visited.has(node.id)) continue;
      visited.add(node.id);
      const path = [...trail, node];
      const agg = aggMap.get(node.id) ?? {
        directItemCount: 0,
        totalItemCount: 0,
        directValue: 0,
        totalValue: 0,
        directChildCount: 0,
        descendantLocationCount: 0,
      };
      output.push({
        ...node,
        depth,
        path,
        directItemCount: agg.directItemCount,
        totalItemCount: agg.totalItemCount,
        directValue: agg.directValue,
        totalValue: agg.totalValue,
        children: build(node.id, depth + 1, path),
      });
    }
    return output;
  }

  return build(null, 0, []);
}

export function flattenLocationTree(
  locations: LocationNode[],
  items: Item[] = []
): Array<{ location: LocationNode; depth: number; pathText: string; totalItemCount: number }> {
  const tree = buildLocationTree(locations, items);
  const result: Array<{ location: LocationNode; depth: number; pathText: string; totalItemCount: number }> = [];

  function walk(nodes: LocationTreeNode[]) {
    for (const node of nodes) {
      const { children, depth, path, directItemCount, totalItemCount, directValue, totalValue, ...rest } = node;
      result.push({
        location: rest,
        depth,
        pathText: path.map((p) => p.name).join(' › '),
        totalItemCount,
      });
      walk(children);
    }
  }

  walk(tree);
  return result;
}

export function canMoveLocation(
  locations: LocationNode[],
  locationId: string,
  newParentId: string | null
): boolean {
  if (newParentId === null) return true;
  if (locationId === newParentId) return false;
  const descendants = getDescendantLocationIds(locations, locationId, true);
  return !descendants.includes(newParentId);
}

export function generateLocationCode(parentCode: string | undefined, name: string, index: number): string {
  const suffix = String(index + 1).padStart(2, '0');
  if (parentCode) return `${parentCode}-${suffix}`;
  const ascii = name.replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, 2);
  const prefix = ascii.length >= 2 ? ascii : 'LOC';
  return `${prefix}-${suffix}`;
}

export function roundMoney(val: number): number {
  return Math.round((val + Number.EPSILON) * 100) / 100;
}
