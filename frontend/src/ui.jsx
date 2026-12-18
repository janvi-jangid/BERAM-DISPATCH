// Small shared pieces: status tag, progress stepper, signed footer.
export const STEPS = ["placed", "accepted", "rider_assigned", "picked_up", "delivered"];
export const label = (s) => s.replace("_", " ");

export const Tag = ({ status }) => (
  <span className={"tag " + status}>
    <i /> {label(status)}
  </span>
);

export function Stepper({ status }) {
  const at = STEPS.indexOf(status);
  return (
    <ol className="stepper" aria-label={"Progress: " + label(status)}>
      {STEPS.map((s, i) => (
        <li key={s} className={i < at ? "done" : i === at ? "now" : ""} title={label(s)} />
      ))}
    </ol>
  );
}

export const Footer = () => (
  <footer className="foot">
    BERAM Dispatch &middot; Designed &amp; built by <b>Janvi Jangid</b>
  </footer>
);
