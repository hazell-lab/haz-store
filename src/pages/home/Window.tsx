import { type DragEvent, Fragment, type PointerEvent, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { PriceDisplay } from "../../components/PriceDisplay.tsx";
import { ProductImage } from "../../components/ProductImage.tsx";
import { WINDOW_SCALE } from "../../config.ts";
import type { Colour, Product } from "../../types.ts";
import { useCart } from "../../hooks/useCart.ts";
import { getFeatured } from "../../utils/catalog.ts";
import { roomStyle, wallName } from "../../utils/rooms.ts";

// how far a drag has to travel before it counts, first as a drag and then as a move to the next product
const DRAG_START = 8;
const DRAG_STEP = 60;

// the first sentence of a description, for the window's one line
function firstSentence(text: string) {
  const end = text.indexOf(". ");
  return end === -1 ? text : text.slice(0, end + 1);
}

// where an item stands on the rail: 0 in front, -1 and 1 beside it, the rest waiting out of sight.
// the rail is a loop, so the last product stands to the left of the first
function railOffset(index: number, active: number, count: number) {
  const raw = (index - active + count) % count;
  return raw > count / 2 ? raw - count : raw;
}

// dragging the rail sideways (mouse or finger) moves to the next or previous product
function useRailDrag(onStep: (step: 1 | -1) => void) {
  const railRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number | null; moved: boolean }>({ x: null, moved: false });

  function release(event: PointerEvent) {
    const { x, moved } = drag.current;
    if (x === null) return;
    drag.current.x = null;
    railRef.current?.classList.remove("is-dragging");
    railRef.current?.style.setProperty("--drag", "0px");
    const distance = event.clientX - x;
    if (event.type === "pointerup" && moved && Math.abs(distance) > DRAG_STEP) onStep(distance < 0 ? 1 : -1);
  }

  return {
    railRef,
    // true right after a drag, so letting go over a product does not open it
    wasDragged: () => drag.current.moved,
    handlers: {
      onPointerDown: (event: PointerEvent) => {
        if (event.button === 0) drag.current = { x: event.clientX, moved: false };
      },
      onPointerMove: (event: PointerEvent) => {
        const { x, moved } = drag.current;
        if (x === null) return;
        const distance = event.clientX - x;
        if (!moved && Math.abs(distance) > DRAG_START) {
          drag.current.moved = true;
          railRef.current?.classList.add("is-dragging");
          railRef.current?.setPointerCapture?.(event.pointerId);
        }
        if (drag.current.moved) railRef.current?.style.setProperty("--drag", distance + "px");
      },
      onPointerUp: release,
      onPointerCancel: release,
      onDragStart: (event: DragEvent) => event.preventDefault(),
    },
  };
}

// the shop window: a room with one product in front of its own name and the next ones waiting on the rail.
// the wall takes the colour of the product. nothing moves unless you choose a name, a colour, or drag the rail
export function Window({ products, loading }: { products: Product[]; loading: boolean }) {
  // photos on a solid backdrop cannot stand in front of a wall, so those products are left to the shop
  const featured = useMemo(
    () =>
      getFeatured(
        products.filter((product) => product.imageFit !== "cover"),
        6,
      ),
    [products],
  );
  const [index, setIndex] = useState(0);
  // the colour chosen for each product, so it is still there when you come back to it
  const [colours, setColours] = useState<Record<number, number>>({});
  const { add } = useCart();
  const count = featured.length;
  const active = Math.min(index, count - 1);
  const product = featured[active];
  const { railRef, wasDragged, handlers } = useRailDrag((step) => setIndex((active + step + count) % count));

  if (!product) {
    return (
      <section className="stage" aria-labelledby="windowTitle" aria-busy={loading}>
        <h1 className="visually-hidden" id="windowTitle">
          Haz Store, a demo electronics store
        </h1>
        {loading && (
          <div role="status">
            <span className="visually-hidden">Loading products</span>
          </div>
        )}
      </section>
    );
  }

  const colourOf = (item: Product): Colour | undefined => item.colours[colours[item.id] ?? 0];
  const urlOf = (item: Product) =>
    "/product/" + item.id + (colours[item.id] ? "?colour=" + encodeURIComponent(colourOf(item)?.name ?? "") : "");
  const colour = colourOf(product);
  const url = urlOf(product);
  const wall = wallName(product.name);

  return (
    <section className="stage" aria-labelledby="windowTitle" style={roomStyle(colour)}>
      <h1 className="visually-hidden" id="windowTitle">
        Haz Store, a demo electronics store
      </h1>

      {/* key: a new name rises onto the wall when the product changes */}
      <h2 className="stage-name" key={"name" + product.id} style={{ "--wide": wall.wide, "--narrow": wall.narrow }}>
        <Link to={url}>
          {wall.lines.map((line, lineIndex) => (
            <Fragment key={line}>
              {lineIndex > 0 && " "}
              <span className="stage-line">{line}</span>
            </Fragment>
          ))}
          {wall.note && " "}
          {wall.note && <span className="stage-note">{wall.note}</span>}
        </Link>
      </h2>

      {/* the products themselves. everything here is also in the index below, so it is hidden from screen readers */}
      <div className="stage-rail" ref={railRef} aria-hidden="true" {...handlers}>
        {featured.map((item, itemIndex) => {
          const offset = railOffset(itemIndex, active, count);
          return (
            <Link
              key={item.id}
              to={urlOf(item)}
              tabIndex={-1}
              draggable={false}
              className={"stage-item" + (offset === 0 ? " is-front" : Math.abs(offset) > 1 ? " is-away" : "")}
              style={{ "--offset": offset, "--fit": WINDOW_SCALE[item.id] ?? 1 }}
              onClick={(event) => {
                if (wasDragged()) {
                  event.preventDefault();
                } else if (offset !== 0) {
                  event.preventDefault();
                  setIndex(itemIndex);
                }
              }}
            >
              <ProductImage
                key={colourOf(item)?.image ?? item.image}
                src={colourOf(item)?.image ?? item.image}
                alt=""
                sizes="(max-width: 768px) 84vw, 640px"
                eager={itemIndex === 0}
              />
            </Link>
          );
        })}
      </div>

      <div className="container stage-foot" key={"foot" + product.id} aria-live="polite">
        <div className="stage-about">
          <p className="stage-line-text">
            <span className="stage-brand">{product.brand}.</span> {firstSentence(product.description)}
          </p>
          {product.colours.length > 1 && (
            <div className="stage-colours" role="group" aria-label={product.name + " colours"}>
              {product.colours.map((item, colourIndex) => (
                <button
                  key={item.name}
                  type="button"
                  className="stage-colour"
                  aria-pressed={item === colour}
                  aria-label={item.name}
                  onClick={() => setColours((current) => ({ ...current, [product.id]: colourIndex }))}
                >
                  <span className="swatch" style={{ "--swatch": item.swatch }} />
                </button>
              ))}
              <span className="stage-colour-name">{colour?.name}</span>
            </div>
          )}
        </div>
        <div className="stage-buy">
          <PriceDisplay product={product} className="stage-price" />
          <div className="stage-actions">
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => add(product.id, 1, { colour: colour?.name })}
              disabled={product.stock === 0}
            >
              {product.stock === 0 ? "Sold out" : "Add to bag"}
              <span className="visually-hidden">: {product.name}</span>
            </button>
            <Link to={url} className="btn btn-outline">
              View product
            </Link>
          </div>
        </div>
      </div>

      <nav className="container stage-index" aria-label="In the window">
        <ul>
          {featured.map((item, itemIndex) => (
            <li key={item.id}>
              <button
                type="button"
                aria-pressed={itemIndex === active}
                onClick={(event) => {
                  setIndex(itemIndex);
                  // on phones the index is a row you swipe, so bring the chosen name fully into it
                  const list = event.currentTarget.closest("ul");
                  const item = event.currentTarget.parentElement;
                  if (!list || !item) return;
                  const inset = parseFloat(getComputedStyle(list).paddingLeft) || 0;
                  list.scrollTo?.({ left: item.offsetLeft - list.offsetLeft - inset, behavior: "smooth" });
                }}
              >
                <span className="stage-index-brand">{item.brand}</span> <span className="stage-index-name">{item.name}</span>
              </button>
            </li>
          ))}
        </ul>
      </nav>
    </section>
  );
}
