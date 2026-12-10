// how the long test works: the same three stages every product page uses, then what is real here, said plainly
const STAGES = [
  {
    when: "First week",
    title: "Setting it up",
    text: "Fit, setup and first impressions. The part most shop pages already cover, so we keep it short.",
  },
  {
    when: "First month",
    title: "Living with it",
    text: "The daily routine: battery on a real commute, the keyboard after a deadline, the watch strap in the rain.",
  },
  {
    when: "Long term",
    title: "Keeping it",
    text: "What wears first, what can be replaced or repaired, and whether it would still be worth buying again.",
  },
];

export function Story() {
  return (
    <section className="section story" id="story" aria-labelledby="storyTitle">
      <div className="container story-inner">
        <div className="story-intro">
          <h2 className="section-title" id="storyTitle">
            How the long test works
          </h2>
          <p className="prose story-lead">
            Most product pages tell you how something feels on day one. Every product here is written up around the questions that come
            later: does the battery still last, does the keyboard still feel right, would you buy it again.
          </p>
        </div>

        <ol className="story-stages">
          {STAGES.map((stage) => (
            <li key={stage.when} className="story-stage">
              <p className="story-when">{stage.when}</p>
              <h3 className="story-stage-title">{stage.title}</h3>
              <p className="story-stage-text">{stage.text}</p>
            </li>
          ))}
        </ol>

        <p className="story-honest">
          <strong>What is real here.</strong> Haz Store is a portfolio project. The products, prices and drawings are made up, the long test
          notes show how a year-long review could read rather than results from real use, and ratings are sample numbers. The bag, checkout
          and order history work, but nothing is charged or shipped.
        </p>
      </div>
    </section>
  );
}
