import { ITEMS, type BagSlot, type ItemId } from '../game/items';

interface Props {
  bag: BagSlot[];
  open: boolean;
  onToggle: () => void;
  onUseItem: (itemId: ItemId) => void;
}

export function ItemBag({ bag, open, onToggle, onUseItem }: Props) {
  const manaCount = bag.find((s) => s.itemId === 'mana_potion')?.count ?? 0;

  return (
    <div className="item-bag-wrap">
      <button type="button" className="btn bag-toggle" onClick={onToggle}>
        Bag ({bag.reduce((n, s) => n + s.count, 0)})
      </button>

      {open && (
        <div className="panel item-bag-panel">
          <div className="bag-title">Item Bag</div>
          <div className="bag-grid">
            {bag.length === 0 && <div className="bag-empty">Walk the map to find drops</div>}
            {bag.map((slot) => {
              const def = ITEMS[slot.itemId];
              return (
                <button
                  key={slot.itemId}
                  type="button"
                  className="bag-slot"
                  onClick={() => onUseItem(slot.itemId)}
                  title={`${def.name}: ${def.description}`}
                >
                  <img src={def.icon} alt={def.name} className="bag-icon" />
                  <span className="bag-count">{slot.count}</span>
                  <span className="bag-name">{def.name}</span>
                </button>
              );
            })}
          </div>
          <div className="bag-hint">
            <kbd>4</kbd> quick-use Mana Potion ({manaCount})
          </div>
        </div>
      )}
    </div>
  );
}
