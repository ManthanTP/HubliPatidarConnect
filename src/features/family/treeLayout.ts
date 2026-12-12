export interface FamilyTreePerson {
  id: string;
  family_id: string;
  full_name: string;
  full_name_local: string | null;
  gender: 'male' | 'female' | 'other' | null;
  father_id: string | null;
  mother_id: string | null;
  spouse_id: string | null;
  photo_url: string | null;
  occupation: string | null;
  area: string | null;
  firms: string[];
}

export interface PositionedTreeUnit {
  unitId: string;
  primary: FamilyTreePerson;
  spouse: FamilyTreePerson | null;
  generation: number;
  x: number;
  y: number;
  width: number;
  height: number;
  hasChildren: boolean;
  childrenCount: number;
  collapsed: boolean;
}

export interface TreeConnectorEdge {
  id: string;
  path: string;
}

export interface FamilyTreeLayout {
  units: PositionedTreeUnit[];
  edges: TreeConnectorEdge[];
  width: number;
  height: number;
}

export const NODE_WIDTH = 216;
export const NODE_HEIGHT = 104;
export const COUPLE_GAP = 20;
export const SIBLING_GAP = 32;
export const GENERATION_GAP = 160;
const PADDING = 48;

interface InternalUnit {
  unitId: string;
  primary: FamilyTreePerson;
  spouse: FamilyTreePerson | null;
  parentUnitId: string | null;
  childUnitIds: string[];
  width: number;
  subtreeWidth: number;
  generation: number;
  x: number;
  y: number;
}

/**
 * Computes a deterministic, non-overlapping generational layout for family nodes
 * including spouse pairs and collapsible subtrees. Handles 300+ nodes in a few milliseconds.
 */
export function buildFamilyTreeLayout(
  persons: FamilyTreePerson[],
  collapsedPrimaryIds: Set<string> = new Set(),
): FamilyTreeLayout {
  if (persons.length === 0) {
    return { units: [], edges: [], width: 400, height: 240 };
  }

  const personById = new Map(persons.map((p) => [p.id, p]));
  const assignedUnitByPerson = new Map<string, string>();
  const units = new Map<string, InternalUnit>();

  // 1. Pair spouses into units (preferring male or earlier entry as primary, linking symmetrically)
  const ordered = [...persons].sort((a, b) => a.full_name.localeCompare(b.full_name));

  for (const person of ordered) {
    if (assignedUnitByPerson.has(person.id)) continue;

    const candidateSpouse =
      person.spouse_id && person.spouse_id !== person.id
        ? personById.get(person.spouse_id)
        : undefined;
    const spouse =
      candidateSpouse && !assignedUnitByPerson.has(candidateSpouse.id) ? candidateSpouse : null;

    // Choose primary: whichever has parents in the family first, else person
    let primary = person;
    let partner = spouse;
    if (
      partner &&
      !primary.father_id &&
      !primary.mother_id &&
      (partner.father_id || partner.mother_id)
    ) {
      primary = partner;
      partner = person;
    }

    const unitId = primary.id;
    assignedUnitByPerson.set(primary.id, unitId);
    if (partner) {
      assignedUnitByPerson.set(partner.id, unitId);
    }

    units.set(unitId, {
      unitId,
      primary,
      spouse: partner,
      parentUnitId: null,
      childUnitIds: [],
      width: partner ? NODE_WIDTH * 2 + COUPLE_GAP : NODE_WIDTH,
      subtreeWidth: 0,
      generation: 0,
      x: 0,
      y: 0,
    });
  }

  // 2. Attach each unit to its parent unit (prefer father_id, fallback to mother_id, also check spouse's parents)
  for (const unit of units.values()) {
    const candidates = [
      unit.primary.father_id,
      unit.primary.mother_id,
      unit.spouse?.father_id ?? null,
      unit.spouse?.mother_id ?? null,
    ];
    for (const parentPersonId of candidates) {
      if (!parentPersonId) continue;
      const parentUnitId = assignedUnitByPerson.get(parentPersonId);
      if (parentUnitId && parentUnitId !== unit.unitId) {
        // Guard against cycles
        let cur: string | null = parentUnitId;
        let cycle = false;
        let steps = 0;
        while (cur && steps < units.size) {
          if (cur === unit.unitId) {
            cycle = true;
            break;
          }
          cur = units.get(cur)?.parentUnitId ?? null;
          steps += 1;
        }
        if (!cycle) {
          unit.parentUnitId = parentUnitId;
          units.get(parentUnitId)?.childUnitIds.push(unit.unitId);
          break;
        }
      }
    }
  }

  const rootUnits = [...units.values()].filter((u) => u.parentUnitId === null);

  // 3. Recursively compute subtree widths respecting collapsed subtrees
  function measureSubtree(unit: InternalUnit, generation: number): number {
    unit.generation = generation;
    const isCollapsed = collapsedPrimaryIds.has(unit.unitId);
    if (isCollapsed || unit.childUnitIds.length === 0) {
      unit.subtreeWidth = unit.width;
      return unit.subtreeWidth;
    }

    let childrenWidth = 0;
    for (let i = 0; i < unit.childUnitIds.length; i += 1) {
      const child = units.get(unit.childUnitIds[i] ?? '');
      if (!child) continue;
      if (i > 0) childrenWidth += SIBLING_GAP;
      childrenWidth += measureSubtree(child, generation + 1);
    }

    unit.subtreeWidth = Math.max(unit.width, childrenWidth);
    return unit.subtreeWidth;
  }

  for (const root of rootUnits) {
    measureSubtree(root, 0);
  }

  // 4. Assign positions top-down
  const visibleUnits: PositionedTreeUnit[] = [];
  const edges: TreeConnectorEdge[] = [];

  function positionSubtree(unit: InternalUnit, leftX: number) {
    unit.x = leftX + (unit.subtreeWidth - unit.width) / 2;
    unit.y = PADDING + unit.generation * GENERATION_GAP;

    const isCollapsed = collapsedPrimaryIds.has(unit.unitId);
    visibleUnits.push({
      unitId: unit.unitId,
      primary: unit.primary,
      spouse: unit.spouse,
      generation: unit.generation,
      x: unit.x,
      y: unit.y,
      width: unit.width,
      height: NODE_HEIGHT,
      hasChildren: unit.childUnitIds.length > 0,
      childrenCount: unit.childUnitIds.length,
      collapsed: isCollapsed,
    });

    if (isCollapsed || unit.childUnitIds.length === 0) return;

    let childrenTotalWidth = 0;
    for (let i = 0; i < unit.childUnitIds.length; i += 1) {
      const child = units.get(unit.childUnitIds[i] ?? '');
      if (!child) continue;
      if (i > 0) childrenTotalWidth += SIBLING_GAP;
      childrenTotalWidth += child.subtreeWidth;
    }

    let cursorX = leftX + (unit.subtreeWidth - childrenTotalWidth) / 2;
    const parentCenterX = unit.x + unit.width / 2;
    const parentBottomY = unit.y + NODE_HEIGHT;
    const midY = parentBottomY + (GENERATION_GAP - NODE_HEIGHT) / 2;

    for (const childId of unit.childUnitIds) {
      const child = units.get(childId);
      if (!child) continue;
      positionSubtree(child, cursorX);
      cursorX += child.subtreeWidth + SIBLING_GAP;

      const childCenterX = child.x + child.width / 2;
      const childTopY = child.y;
      edges.push({
        id: `${unit.unitId}->${child.unitId}`,
        path: `M ${String(parentCenterX)} ${String(parentBottomY)} V ${String(midY)} H ${String(childCenterX)} V ${String(childTopY)}`,
      });
    }
  }

  let rootCursorX = PADDING;
  for (const root of rootUnits) {
    positionSubtree(root, rootCursorX);
    rootCursorX += root.subtreeWidth + SIBLING_GAP * 1.5;
  }

  const maxX = Math.max(...visibleUnits.map((u) => u.x + u.width), 400);
  const maxY = Math.max(...visibleUnits.map((u) => u.y + u.height), 240);

  return {
    units: visibleUnits,
    edges,
    width: maxX + PADDING,
    height: maxY + PADDING,
  };
}
