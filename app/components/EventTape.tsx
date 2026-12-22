const NAMES = ['HackXpress', 'Project Expo', 'Glitch Hunters', 'Mystique', 'Pixel Blend', 'Frame Flix', 'Fun Frenzy'];

function Strip({ className }: { className: string }) {
  return (
    <div className={`tape ${className}`}>
      <div className="tape-track">
        {[0, 1].map((copy) => (
          <span key={copy} className="tape-group">
            {NAMES.map((name) => (
              <span key={name} className="tape-item">{name}</span>
            ))}
          </span>
        ))}
      </div>
    </div>
  );
}

/** Two crossed festival tapes carrying the event names, scrolling in opposite directions. */
export default function EventTape() {
  return (
    <div className="tapes" aria-hidden="true">
      <Strip className="tape-amber" />
      <Strip className="tape-violet" />
    </div>
  );
}
