import { Icon } from "./Icon.jsx";

// ratings are sample data: there are no customer reviews behind them, and the labels say so

// compact rating for product cards
export function RatingBadge({ rating }) {
  return (
    <span
      className="rating"
      aria-label={"Sample rating " + rating.toFixed(1) + " out of 5"}
      title="Sample rating, not from customer reviews"
    >
      <Icon name="star" className="icon-fill" />
      {rating.toFixed(1)}
    </span>
  );
}

// one star and the number, with a plain note on where it comes from
// (five stars for a 4.7 suggested a precision the data does not have)
export function RatingNote({ rating }) {
  return (
    <p className="rating rating-note">
      <Icon name="star" className="icon-fill" />
      <span>
        <strong>{rating.toFixed(1)}</strong> sample rating
        <span className="rating-note-source">, not from customer reviews</span>
      </span>
    </p>
  );
}
