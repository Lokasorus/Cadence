import React from "react";
export default function Panel({reviews}) {
  const done = reviews.filter(value => value === true).length;
  if (!reviews.length) return <p id="report">No reviews</p>;
  return <section>
    <h2>Finished reviews</h2>
    <meter aria-label="Completion" min="0" max={reviews.length}
      value={done} />
    <p id="report" role="status">{done} of {reviews.length}</p>
  </section>;
}
