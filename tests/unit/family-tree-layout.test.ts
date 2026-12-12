import { describe, expect, it } from 'vitest';
import { buildFamilyTreeLayout, type FamilyTreePerson } from '@/features/family/treeLayout';

function generateSyntheticTree(count: number): FamilyTreePerson[] {
  const result: FamilyTreePerson[] = [];
  for (let i = 0; i < count; i += 1) {
    const parentIdx = i === 0 ? null : Math.floor((i - 1) / 3);
    result.push({
      id: `p-${String(i)}`,
      family_id: 'fam-1',
      full_name: `Person ${String(i).padStart(3, '0')}`,
      full_name_local: null,
      gender: i % 2 === 0 ? 'male' : 'female',
      father_id: parentIdx !== null ? `p-${String(parentIdx)}` : null,
      mother_id: null,
      spouse_id: null,
      photo_url: null,
      occupation: null,
      area: null,
      firms: i % 5 === 0 ? [`Firm ${String(i)}`] : [],
    });
  }
  return result;
}

describe('buildFamilyTreeLayout', () => {
  it('lays out 300 nodes quickly without overlapping coordinates', () => {
    const persons = generateSyntheticTree(300);
    const start = performance.now();
    const layout = buildFamilyTreeLayout(persons);
    const elapsedMs = performance.now() - start;

    expect(layout.units).toHaveLength(300);
    expect(layout.edges).toHaveLength(299);
    expect(elapsedMs).toBeLessThan(250);

    // Ensure no two sibling/generation units occupy identical coordinates
    const coordKeys = new Set(layout.units.map((u) => `${String(Math.round(u.x))}:${String(u.y)}`));
    expect(coordKeys.size).toBe(300);
  });

  it('pairs spouses horizontally and hides collapsed subtrees', () => {
    const sample: FamilyTreePerson[] = [
      {
        id: 'dad',
        family_id: 'fam-1',
        full_name: 'Ramesh Patel',
        full_name_local: null,
        gender: 'male',
        father_id: null,
        mother_id: null,
        spouse_id: 'mom',
        photo_url: null,
        occupation: null,
        area: null,
        firms: ['Patel Agro'],
      },
      {
        id: 'mom',
        family_id: 'fam-1',
        full_name: 'Geeta Patel',
        full_name_local: null,
        gender: 'female',
        father_id: null,
        mother_id: null,
        spouse_id: 'dad',
        photo_url: null,
        occupation: null,
        area: null,
        firms: [],
      },
      {
        id: 'kid',
        family_id: 'fam-1',
        full_name: 'Karan Patel',
        full_name_local: null,
        gender: 'male',
        father_id: 'dad',
        mother_id: 'mom',
        spouse_id: null,
        photo_url: null,
        occupation: null,
        area: null,
        firms: [],
      },
    ];

    const expanded = buildFamilyTreeLayout(sample);
    expect(expanded.units).toHaveLength(2);
    expect(expanded.edges).toHaveLength(1);

    const rootUnitId = expanded.units[0]?.unitId ?? '';
    const collapsed = buildFamilyTreeLayout(sample, new Set([rootUnitId]));
    expect(collapsed.units).toHaveLength(1);
    expect(collapsed.edges).toHaveLength(0);
  });
});
