import { useRef, useState } from "react";
import { Icon } from "./Icon.jsx";
import { ProductImage } from "./ProductImage.jsx";
import { departmentSlug } from "../config.js";

// the product drawing on its plate, with labelled callouts, a close-up, sometimes a second angle, and click or tap to zoom.
// callouts only show on the full view; zooming hides them so nothing covers the detail
export function ProductGallery({ product }) {
  const views = [
    { src: product.image, alt: product.imageAlt, kind: "full" },
    ...product.gallery.map((item) => ({ ...item, kind: "detail" })),
  ];
  const [index, setIndex] = useState(0);
  const [zoomed, setZoomed] = useState(false);
  const [labels, setLabels] = useState(true);
  const frameRef = useRef(null);
  const view = views[index];
  const callouts = view.kind === "full" && labels && !zoomed ? product.callouts : [];

  function moveZoom(event) {
    const frame = frameRef.current;
    if (!frame) return;
    // keyboard clicks have no pointer position, so zoom into the centre
    if (!event || event.detail === 0 || event.clientX === undefined) {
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

  function showView(next) {
    setIndex(next);
    setZoomed(false);
  }

  return (
    <div className="pdp-gallery" data-dept={departmentSlug(product.category)}>
      <div className={"pdp-plate is-" + view.kind}>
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
          <ProductImage key={view.src} src={view.src} alt="" eager={index === 0} />
          <span className="visually-hidden">Zoom: {view.alt}</span>
        </button>

        {callouts.length > 0 && (
          <ul className="callouts" aria-label="Labelled features">
            {callouts.map((callout) => (
              <li
                key={callout.label}
                className={"callout" + (callout.x >= 55 ? " is-left" : "")}
                style={{ "--x": callout.x + "%", "--y": callout.y + "%" }}
              >
                <span className="callout-label">{callout.label}</span>
              </li>
            ))}
          </ul>
        )}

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
                className="view-thumb"
                aria-pressed={itemIndex === index}
                aria-label={item.kind === "full" ? "Full view" : item.label + ": " + item.alt}
                onClick={() => showView(itemIndex)}
              >
                <img src={item.src} alt="" loading="lazy" decoding="async" />
              </button>
            ))}
          </div>
        )}
        {product.callouts.length > 0 && view.kind === "full" && (
          <button type="button" className="btn-link btn-link-muted label-toggle" aria-pressed={labels} onClick={() => setLabels(!labels)}>
            {labels ? "Hide labels" : "Show labels"}
          </button>
        )}
      </div>
      <p className="source-note">Original drawing of a fictional product, not a photograph.</p>
    </div>
  );
}
