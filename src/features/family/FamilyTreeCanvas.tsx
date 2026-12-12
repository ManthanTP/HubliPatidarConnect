import { select } from 'd3-selection';
import { zoom, zoomIdentity, type ZoomBehavior, type ZoomTransform } from 'd3-zoom';
import {
  Building2,
  ChevronDown,
  ChevronRight,
  Maximize2,
  RotateCcw,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Icon } from '@/components/Icon';
import { Avatar, Badge, Button } from '@/components/ui';
import {
  buildFamilyTreeLayout,
  COUPLE_GAP,
  NODE_HEIGHT,
  NODE_WIDTH,
  type FamilyTreePerson,
} from '@/features/family/treeLayout';
import { cn } from '@/lib/cn';

interface PersonCardProps {
  person: FamilyTreePerson;
  selected: boolean;
  onSelect: (person: FamilyTreePerson) => void;
  x: number;
  y: number;
}

function PersonNodeCard({ person, selected, onSelect, x, y }: PersonCardProps) {
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onSelect(person);
      }}
      style={{
        left: `${String(x)}px`,
        top: `${String(y)}px`,
        width: `${String(NODE_WIDTH)}px`,
        height: `${String(NODE_HEIGHT)}px`,
      }}
      className={cn(
        'absolute flex items-center gap-2.5 rounded-card border bg-surface p-2.5 text-left shadow-brand-sm transition-all duration-200 hover:border-magenta focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-magenta',
        selected ? 'border-gold ring-2 ring-gold' : 'border-border dark:border-muted/60',
      )}
    >
      <Avatar src={person.photo_url} name={person.full_name} size="sm" />
      <div className="min-w-0 flex-1 space-y-0.5">
        <p className="truncate text-sm font-bold text-ink">{person.full_name}</p>
        {person.full_name_local ? (
          <p className="truncate text-[11px] text-muted">{person.full_name_local}</p>
        ) : null}
        {person.firms.length > 0 ? (
          <p className="flex items-center gap-1 truncate text-[11px] font-medium text-brand dark:text-magenta">
            <Icon icon={Building2} size={11} />
            <span className="truncate">{person.firms[0]}</span>
          </p>
        ) : person.occupation ? (
          <p className="truncate text-[11px] text-muted">{person.occupation}</p>
        ) : null}
      </div>
    </button>
  );
}

export interface FamilyTreeCanvasProps {
  persons: FamilyTreePerson[];
  selectedPersonId: string | null;
  onSelectPerson: (person: FamilyTreePerson) => void;
}

export function FamilyTreeCanvas({
  persons,
  selectedPersonId,
  onSelectPerson,
}: FamilyTreeCanvasProps) {
  const { t } = useTranslation();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const zoomBehaviorRef = useRef<ZoomBehavior<HTMLDivElement, unknown> | null>(null);
  const [transform, setTransform] = useState<{ x: number; y: number; k: number }>({
    x: 0,
    y: 0,
    k: 1,
  });

  // For large families (>40 members), start with generation > 1 units collapsed for lazy progressive reveal
  const [collapsedIds, setCollapsedIds] = useState<Set<string>>(() => {
    if (persons.length <= 40) return new Set();
    const rootLayout = buildFamilyTreeLayout(persons);
    return new Set(
      rootLayout.units.filter((u) => u.generation >= 1 && u.hasChildren).map((u) => u.unitId),
    );
  });

  const layout = useMemo(
    () => buildFamilyTreeLayout(persons, collapsedIds),
    [persons, collapsedIds],
  );

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const behavior = zoom<HTMLDivElement, unknown>()
      .scaleExtent([0.25, 2.2])
      .on('zoom', (event: { transform: ZoomTransform }) => {
        const next = event.transform;
        setTransform({ x: next.x, y: next.y, k: next.k });
      });

    zoomBehaviorRef.current = behavior;
    const selection = select(el);
    selection.call(behavior);

    // Center initial view slightly from top-left padding
    const containerWidth = el.clientWidth || 640;
    const initialX = Math.max(16, (containerWidth - Math.min(layout.width, containerWidth)) / 2);
    selection.call((sel) => {
      behavior.transform(sel, zoomIdentity.translate(initialX, 16).scale(1));
    });

    return () => {
      selection.on('.zoom', null);
    };
  }, [layout.width]);

  const handleZoomBy = (factor: number) => {
    const el = containerRef.current;
    const behavior = zoomBehaviorRef.current;
    if (!el || !behavior) return;
    select(el).call((sel) => {
      behavior.scaleBy(sel, factor);
    });
  };

  const handleResetZoom = () => {
    const el = containerRef.current;
    const behavior = zoomBehaviorRef.current;
    if (!el || !behavior) return;
    const containerWidth = el.clientWidth || 640;
    const initialX = Math.max(16, (containerWidth - Math.min(layout.width, containerWidth)) / 2);
    select(el).call((sel) => {
      behavior.transform(sel, zoomIdentity.translate(initialX, 16).scale(1));
    });
  };

  const toggleCollapse = (unitId: string) => {
    setCollapsedIds((prev) => {
      const next = new Set(prev);
      if (next.has(unitId)) {
        next.delete(unitId);
      } else {
        next.add(unitId);
      }
      return next;
    });
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => {
              handleZoomBy(1.25);
            }}
            aria-label={t('familyTree.zoomIn')}
          >
            <Icon icon={ZoomIn} size={15} />
            <span className="hidden sm:inline">{t('familyTree.zoomIn')}</span>
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => {
              handleZoomBy(0.8);
            }}
            aria-label={t('familyTree.zoomOut')}
          >
            <Icon icon={ZoomOut} size={15} />
            <span className="hidden sm:inline">{t('familyTree.zoomOut')}</span>
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={handleResetZoom}
            aria-label={t('familyTree.resetView')}
          >
            <Icon icon={RotateCcw} size={15} />
            <span className="hidden sm:inline">{t('familyTree.resetView')}</span>
          </Button>
          {collapsedIds.size > 0 ? (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => {
                setCollapsedIds(new Set());
              }}
            >
              <Icon icon={Maximize2} size={15} />
              {t('familyTree.expandAll')}
            </Button>
          ) : null}
        </div>
        <Badge variant="brand">
          {persons.length} {t('nav.members')}
        </Badge>
      </div>

      <div
        ref={containerRef}
        className="relative h-[520px] w-full cursor-grab overflow-hidden rounded-card border border-border bg-bg active:cursor-grabbing dark:border-muted/60"
        aria-label={t('familyTree.title')}
      >
        <div
          style={{
            transform: `translate(${String(transform.x)}px, ${String(transform.y)}px) scale(${String(transform.k)})`,
            transformOrigin: '0 0',
            width: `${String(layout.width)}px`,
            height: `${String(layout.height)}px`,
          }}
          className="relative will-change-transform"
        >
          <svg
            width={layout.width}
            height={layout.height}
            className="pointer-events-none absolute inset-0"
            aria-hidden="true"
          >
            {layout.edges.map((edge) => (
              <path
                key={edge.id}
                d={edge.path}
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                className="text-magenta/70"
              />
            ))}
            {layout.units
              .filter((u) => u.spouse !== null)
              .map((u) => {
                const yMid = u.y + NODE_HEIGHT / 2;
                const x1 = u.x + NODE_WIDTH;
                const x2 = x1 + COUPLE_GAP;
                return (
                  <line
                    key={`spouse-${u.unitId}`}
                    x1={x1}
                    y1={yMid}
                    x2={x2}
                    y2={yMid}
                    stroke="currentColor"
                    strokeWidth={2.5}
                    className="text-gold"
                  />
                );
              })}
          </svg>

          {layout.units.map((unit) => (
            <div key={unit.unitId}>
              <PersonNodeCard
                person={unit.primary}
                selected={selectedPersonId === unit.primary.id}
                onSelect={onSelectPerson}
                x={unit.x}
                y={unit.y}
              />
              {unit.spouse ? (
                <PersonNodeCard
                  person={unit.spouse}
                  selected={selectedPersonId === unit.spouse.id}
                  onSelect={onSelectPerson}
                  x={unit.x + NODE_WIDTH + COUPLE_GAP}
                  y={unit.y}
                />
              ) : null}
              {unit.hasChildren ? (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleCollapse(unit.unitId);
                  }}
                  style={{
                    left: `${String(unit.x + unit.width / 2 - 14)}px`,
                    top: `${String(unit.y + NODE_HEIGHT - 12)}px`,
                  }}
                  aria-label={
                    unit.collapsed
                      ? t('familyTree.expandChildren')
                      : t('familyTree.collapseChildren')
                  }
                  className="absolute z-10 flex h-7 w-7 items-center justify-center rounded-full border border-border bg-surface text-ink shadow-brand-sm transition-colors hover:border-magenta"
                >
                  <Icon icon={unit.collapsed ? ChevronRight : ChevronDown} size={14} />
                </button>
              ) : null}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
