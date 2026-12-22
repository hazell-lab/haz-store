import { type MouseEvent, useRef, useState } from "react";
import type { Colour, Product } from "../types.ts";
import { Icon } from "./Icon.tsx";
import { roomStyle } from "../utils/rooms.ts";
import { ProductImage } from "./ProductImage.tsx";

// the maker's photo of the chosen colour on its field, any extra views beside it, and click or tap to zoom
export function ProductGallery({ product, colour }: { product: Product; colour?: Colour }) {
  const views = [
    { src: colour?.image ?? product.image, alt: colour?.imageAlt ?? product.imageAlt, label: colour?.name ?? "Front" },
    ...product.gallery,
  ];
  const [index, setIndex] = useState(0);
  const [zoomed, setZoomed] = useState(false);
  const frameRef = useRef<HTMLButtonElement>(null);
  const view = views[Math.min(index, views.length - 1)];

  // a new colour shows its own photo from the start
  const [lastColour, setLastColour] = useState(colour?.name);
  if (colour?.name !== lastColour) {
    setLastColour(colour?.name);
    setIndex(0);
    setZoomed(false);
  }

  function moveZoom(event: MouseEvent) {
    const frame = frameRef.current;
    if (!frame) return;
    // keyboard clicks have no pointer position, so zoom into the centre
    if (event.type === "click" && event.detail === 0) {
      frame.style.setProperty("--zx", "50%");
      frame.style.setProperty("--zy", "50%");
      return;
    }
    const box = frame.getBoundingClientRect();
    const x = Math.min(Math.max((event.clientX - box.left) / box.width, 0), 1);
    const y = Math.min(Math.max((event.clientY - box.top) / box.height, 0), 1);
    frame.style.setProperty("--zx", x * 100 + "%");
    frame.style.setProperty("--zy", y * 100 + "%");
  }

  function showView(next: number) {
    setIndex(next);
    setZoomed(false);
  }

  return (
    <div className="pdp-gallery" style={roomStyle(colour)}>
      <div className={"pdp-plate" + (product.imageFit === "cover" && index === 0 ? " is-cover" : "")}>
        <button
          ref={frameRef}
          type="button"
          className={"zoom-frame" + (zoomed ? " is-zoomed" : "")}
          aria-pressed={zoomed}
          onClick={(event) => {
            if (!zoomed) moveZoom(event);
            setZoomed(!zoomed);
          }}
          onPointerMove={(event) => zoomed && moveZoom(event)}
          onPointerLeave={(event) => event.pointerType === "mouse" && setZoomed(false)}
        >
          {/* the button text names the image, so the image itself is not read twice */}
          <ProductImage
            key={view.src}
            src={view.src}
            alt=""
            sizes={zoomed ? "200vw" : "(max-width: 900px) 92vw, 52vw"}
            eager={index === 0}
          />
          <span className="visually-hidden">Zoom: {view.alt}</span>
        </button>
        <span className="zoom-hint" aria-hidden="true">
          <Icon name="zoom" />
          {zoomed ? "Click to zoom out" : "Click to zoom"}
        </span>
      </div>

      <div className="pdp-gallery-bar">
        {views.length > 1 && (
          <div className="view-switch" role="group" aria-label="Choose a view">
            {views.map((item, itemIndex) => (
              <button
                key={item.src}
                type="button"
                className={"view-thumb" + (product.imageFit === "cover" && itemIndex === 0 ? " is-cover" : "")}
                aria-pressed={itemIndex === index}
                aria-label={item.label + ": " + item.alt}
                onClick={() => showView(itemIndex)}
              >
                <ProductImage src={item.src} alt="" />
              </button>
            ))}
          </div>
        )}
        <p className="source-note">Photographs from {product.brand}.</p>
      </div>
    </div>
  );
}
