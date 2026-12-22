const LAYERS = [3, 5, 5, 2];
const W = 600;
const H = 300;

const nodes = LAYERS.map((count, layer) =>
  Array.from({ length: count }, (_, i) => ({
    x: 40 + (layer * (W - 80)) / (LAYERS.length - 1),
    y: ((i + 1) * H) / (count + 1),
  }))
);
const edges = nodes.slice(1).flatMap((layer, l) =>
  nodes[l].flatMap((a) => layer.map((b) => ({ a, b })))
);

/** Decorative neural network: signals travel layer to layer along a few of the connections. */
export default function NeuralNet({ className = '' }: { className?: string }) {
  return (
    <svg className={`nx-neural ${className}`.trim()} viewBox={`0 0 ${W} ${H}`} aria-hidden="true" focusable="false">
      {edges.map(({ a, b }, i) => (
        <line key={i} x1={a.x} y1={a.y} x2={b.x} y2={b.y} className="nx-neural-edge" />
      ))}
      {edges.map(({ a, b }, i) =>
        i % 4 === 1 ? (
          <line
            key={`p${i}`}
            x1={a.x}
            y1={a.y}
            x2={b.x}
            y2={b.y}
            pathLength={100}
            className="nx-neural-pulse"
            style={{ animationDelay: `${((i * 0.37) % 3).toFixed(2)}s` }}
          />
        ) : null
      )}
      {nodes.flat().map((n, i) => (
        <circle
          key={`n${i}`}
          cx={n.x}
          cy={n.y}
          r={6}
          className="nx-neural-node"
          style={{ animationDelay: `${((i * 0.53) % 3).toFixed(2)}s` }}
        />
      ))}
    </svg>
  );
}
