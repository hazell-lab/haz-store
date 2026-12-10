import { Icon } from "../../components/Icon.jsx";

// how the store works, said plainly: what is real here and what is sample content
const POINTS = [
  {
    icon: "eye",
    title: "The products are fictional",
    text: "Every product, brand and price is made up for this portfolio project. The drawings are original, so nothing borrows a real brand's photos.",
  },
  {
    icon: "star",
    title: "The reviews are illustrative",
    text: "Each long test is written to show how a year-long review could read. Nobody has used these products, and ratings are sample numbers, not customer reviews.",
  },
  {
    icon: "card",
    title: "Nothing is charged or shipped",
    text: "The bag, checkout and order history work, but they only save to this browser. No payment details are asked for.",
  },
];

export function Story() {
  return (
    <section className="section story" id="story" aria-labelledby="storyTitle">
      <div className="container story-inner">
        <h2 className="section-title story-title" id="storyTitle">
          How the long test works
        </h2>
        <p className="prose story-lead">
          Most product pages tell you how something feels on day one. Haz Store is built around the questions that come later: does the
          battery still last, does the keyboard still feel right, would you buy it again.
        </p>
        <ul className="story-points">
          {POINTS.map((point) => (
            <li key={point.title}>
              <Icon name={point.icon} />
              <h3>{point.title}</h3>
              <p>{point.text}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
